"""Run against the local dev adapter. No model requests or credentials."""
import json,urllib.request,urllib.error
opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
base='http://127.0.0.1:4196'
for path in ['/','/app.js','/queue-ui.mjs','/workflow.mjs','/evaluation.mjs','/evaluate.html','/evaluate.js','/evaluation_samples.json','/evaluation_reviews.csv']:
    response=opener.open(base+path)
    assert response.status==200
    if path.endswith('.mjs'):assert 'application/javascript' in response.headers['Content-Type']
status=json.load(opener.open(base+'/api/status'))
assert set(status)=={'configured','model','server_managed','access_code_required','max_batch','configuration_note'}
for path in ['/evaluation/references_agent.json','/.env','/lib/core.mjs']:
    try:
        opener.open(base+path)
        raise AssertionError(f'Private path served: {path}')
    except urllib.error.HTTPError as error:
        assert error.code==404
print('PASS: nine assets, correct module MIME types, public-only status, three private paths excluded. No model calls.')
