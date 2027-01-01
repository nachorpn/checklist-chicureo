const fs=require('fs');
let rules=fs.readFileSync('rules/gestark-v45.txt','utf8');
const patch=(a,b)=>{if(rules.split(a).length!==2)throw Error(a);rules=rules.replace(a,b)};
patch('      function restoring() {\n        let t = get(trashPath()).data;',`      // Only the import service can append imported drafts. Native V1 is Noah-only.
      function safeEntry(e) {
        let p=get(membershipPath()).data;
        return e is map && e.actions is string && e.actor == p.username
          && !e.actions.matches('(?s)IMPORT_OF_DRAFT_2.*')
          && (!e.actions.matches('(?s)PREPARACION_OF_V1.*')
            || (p.username == 'AGCH' && p.role == 'user'
              && get(/databases/$(database)/documents/gestark_import_policy_v1/operators).data.noah == request.auth.uid));
      }
      function appendOnly(a,b){
        return a == b || (b.size()==a.size()+1 && b==a.concat([b[a.size()]]) && safeEntry(b[a.size()]));
      }
      function restoring() {
        let t = get(trashPath()).data;`);
patch('        && !exists(trashPath())\n        && request.resource.data.revision == 1','        && !exists(trashPath()) && request.resource.data.data.history.size()==0\n        && request.resource.data.revision == 1');
patch('        && resource.data.data.state < 3\n        && noahChange','        && resource.data.data.state < 3\n        && appendOnly(resource.data.data.history,request.resource.data.data.history)\n        && noahChange');
fs.writeFileSync('demo/candidate.rules',rules);
