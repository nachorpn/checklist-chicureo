"""Agregados públicos. Sin dependencias ni acceso a Firebase o a cifras de la agencia."""
import datetime as dt
import json
import math
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

TODAY = dt.datetime.now(ZoneInfo('America/Santiago')).date()
OUTPUT = Path('observacion.json')
FEED = Path('../feed/economia.json')
BCCH = {
    'imacec': 'F032.IMC.IND.Z.Z.EP18.Z.Z.0.M',
    'ipc': 'F074.IPC.IND.Z.EP23.C.M',
    'desempleo': 'F049.DES.TAS.INE9.10.M',
    'tpm': 'F022.TPM.TIN.D001.NO.Z.D',
    'dolar': 'F073.TCO.PRE.Z.D',
}
KEYS = set(BCCH) | {'brent', 'china', 'vestuario'}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise ValueError('redirect')


def query(base, params, headers=None):
    req = urllib.request.Request(base + '?' + urllib.parse.urlencode(params), headers=headers or {})
    with urllib.request.build_opener(NoRedirect).open(req, timeout=15) as res:
        raw = res.read(4000000)
        try:
            return json.loads(raw.decode('utf-8-sig'))
        except UnicodeDecodeError:
            if not base.startswith('https://si3.bcentral.cl/'):
                raise
            return json.loads(raw.decode('latin-1'))


def credential(name):
    token = os.environ[name].strip()
    if not token:
        raise KeyError()
    return token


def monthly(rows):
    groups = {}
    for day, val in rows:
        if day >= TODAY.replace(day=1) or val in (None, '.', '', 'NaN'):
            continue
        x = float(val)
        if math.isfinite(x):
            groups.setdefault(day.isoformat()[:7], []).append(x)
    return {m: sum(v) / len(v) for m, v in groups.items()}


def chile(code):
    doc = query('https://si3.bcentral.cl/SieteRestWS/SieteRestWS.ashx', {
        'token': credential('BCCH_API_TOKEN'), 'function': 'GetSeries', 'timeseries': code,
        'firstdate': TODAY - dt.timedelta(days=660), 'lastdate': TODAY})
    series = doc['Series']
    if doc['Codigo'] != 0 or series['seriesId'] != code:
        raise ValueError()
    obs = series['Obs']
    print('BDE', code, len(obs), 'registros, válidos:', sum(r.get('statusCode') == 'OK' for r in obs), flush=True)
    return monthly((dt.datetime.strptime(r['indexDateString'], '%d-%m-%Y').date(), r['value'])
                   for r in obs if r['statusCode'] == 'OK')


def brent():
    doc = query('https://api.stlouisfed.org/fred/series/observations', {
        'api_key': credential('FRED_API_KEY'), 'series_id': 'MCOILBRENTEU',
        'file_type': 'json', 'observation_start': TODAY - dt.timedelta(days=660)})
    return monthly((dt.date.fromisoformat(r['date']), r['value']) for r in doc['observations'])


def trade():
    rows = {}
    day = TODAY.replace(day=1)
    periods = []
    for _ in range(21):
        day = (day - dt.timedelta(days=1)).replace(day=1)
        periods.append(day.strftime('%Y%m'))
    for i in range(0, len(periods), 7):
        if i:
            time.sleep(5)
        params = {
            'period': ','.join(periods[i:i+7]), 'reporterCode': 152, 'partnerCode': 156,
            'partner2Code': 0, 'cmdCode': 'TOTAL,61,62', 'flowCode': 'M',
            'motCode': 0, 'customsCode': 'C00', 'includeDesc': 'false'}
        headers = {'Ocp-Apim-Subscription-Key': credential('COMTRADE_API_KEY')}
        for attempt in range(2):
            try:
                doc = query('https://comtradeapi.un.org/data/v1/get/C/M/HS', params, headers)
                break
            except urllib.error.HTTPError as exc:
                wait = exc.headers.get('Retry-After', '30')
                if exc.code != 429 or attempt or not wait.isdigit() or int(wait) > 60:
                    raise
                time.sleep(max(15, int(wait)))
        for row in doc['data']:
            period = str(row['period'])
            if (period not in periods or row['reporterCode'] != 152 or row['partnerCode'] != 156
                    or row['flowCode'] != 'M' or row['primaryValue'] is None):
                continue
            group = rows.setdefault(period[:4] + '-' + period[4:], {})
            code = row['cmdCode']
            if code in group:
                raise ValueError()
            group[code] = float(row['primaryValue'])
    return {'china': {m: v['TOTAL'] for m, v in rows.items() if 'TOTAL' in v},
            'vestuario': {m: v['61'] + v['62'] for m, v in rows.items() if '61' in v and '62' in v}}


def signal(key, values):
    # Solo variación en doce meses (puntos porcentuales para tasas).
    for period in sorted(values, reverse=True):
        prev = str(int(period[:4])-1) + period[4:]
        if prev not in values or values[prev] <= 0:
            continue
        value = (values[period] - values[prev] if key in ('tpm', 'desempleo')
                 else 100 * (values[period] / values[prev] - 1))
        if not math.isfinite(value) or abs(value) > 1000:
            raise ValueError()
        return [period, round(value, 3)]
    raise LookupError()


def fetch():
    data = {}
    def collect(keys, fn):
        try:
            result = fn()
            for key in keys:
                data[key] = signal(key, result[key])
                print(key, 'OK', data[key][0], flush=True)
        except Exception as exc:
            # Nunca imprimir excepciones ni respuestas que puedan contener credenciales.
            status = exc.code if isinstance(exc, urllib.error.HTTPError) else type(exc).__name__
            print('::warning::Fuente no disponible', ','.join(keys), status, flush=True)
    for key, code in BCCH.items():
        collect([key], lambda: {key: chile(code)})
    collect(['brent'], lambda: {'brent': brent()})
    collect(['china', 'vestuario'], trade)
    if not data:
        sys.exit('Sin fuentes válidas. Se conserva la publicación anterior.')
    OUTPUT.write_text(json.dumps({'day': TODAY.isoformat(), 'data': data}, allow_nan=False))


def merge():
    snapshot = json.loads(OUTPUT.read_text())
    if (snapshot['day'] != TODAY.isoformat() or not set(snapshot['data']) <= KEYS
            or not snapshot['data']):
        raise ValueError()
    archive = json.loads(FEED.read_text()) if FEED.exists() else []
    # Conservar cada fecha de disponibilidad. Las revisiones no reescriben el pasado.
    if archive and archive[-1]['day'] == snapshot['day']:
        snapshot['data'] = {**archive.pop()['data'], **snapshot['data']}
    if archive and archive[-1]['day'] >= snapshot['day']:
        raise ValueError()
    FEED.write_text(json.dumps(archive[-1499:] + [snapshot], separators=(',', ':'), allow_nan=False) + '\n')


if __name__ == '__main__':
    {'fetch': fetch, 'merge': merge}[sys.argv[1]]()
