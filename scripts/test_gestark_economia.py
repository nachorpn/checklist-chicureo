import datetime as dt
import tempfile
import unittest
from pathlib import Path
import gestark_economia as g


class TestEconomia(unittest.TestCase):
    def test_periods(self):
        self.assertEqual(g.monthly([(dt.date(2024,1,1), '10'), (dt.date(2024,1,2), '20'),
                                    (g.TODAY, 3)]), {'2024-01': 15})
        values = {'2024-01': 2, '2025-01': 3, '2025-02': 8}
        self.assertEqual(g.signal('tpm', values), ['2025-01', 1])
        self.assertEqual(g.signal('dolar', values), ['2025-01', 50])
        with self.assertRaises(LookupError):
            g.signal('ipc', {'2024-01': 0, '2025-01': 10})

    def test_merge(self):
        with tempfile.TemporaryDirectory() as tmp:
            g.OUTPUT, g.FEED = Path(tmp)/'in', Path(tmp)/'out'
            prior = {'day':'2024-01-02','data':{'ipc':['2023-11', 3]}}
            g.FEED.write_text(g.json.dumps([prior]))
            sample = {'day':g.TODAY.isoformat(),'data':{'ipc':['2025-01', 2]}}
            g.OUTPUT.write_text(g.json.dumps(sample))
            g.merge()
            g.merge()
            self.assertEqual(g.json.loads(g.FEED.read_text()), [prior, sample])


if __name__ == '__main__':
    unittest.main()
