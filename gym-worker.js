let ready;
self.onmessage=async ({data:m})=>{try{if(!ready){importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js');ready=loadPyodide();}const py=await ready;if(m.type==='init'){postMessage({type:'ready'});return;}py.globals.set('_gym_payload',JSON.stringify(m));const result=await py.runPythonAsync(`
import json, io, contextlib, builtins, traceback
_gym_m = json.loads(_gym_payload)
_gym_results = []
class _GymOutput(io.StringIO):
    def write(self, s):
        if self.tell()+len(s)>16000: raise RuntimeError('Output limit exceeded')
        return super().write(s)
for _gym_case in _gym_m['cases']:
    _gym_out = _GymOutput()
    _gym_inputs = iter(_gym_case['data'] if _gym_m['mode']=='input' else [])
    def _gym_input(prompt=''):
        try: return str(next(_gym_inputs))
        except StopIteration: raise EOFError('No more test inputs')
    _gym_b = dict(vars(builtins)); _gym_b['input'] = _gym_input
    _gym_ns = {'__builtins__':_gym_b,'__name__':'__main__'}
    if _gym_m['mode']=='vars': _gym_ns.update(_gym_case['data'])
    _gym_error = ''
    try:
        with contextlib.redirect_stdout(_gym_out), contextlib.redirect_stderr(_gym_out):
            exec(compile(_gym_m['code'],'main.py','exec'),_gym_ns)
    except BaseException as e:
        _gym_error = type(e).__name__ + ': ' + str(e)
    _gym_actual = _gym_out.getvalue().strip()
    _gym_results.append({'actual':_gym_actual,'error':_gym_error,'pass':not _gym_error and _gym_actual==_gym_case['expected'].strip()})
json.dumps(_gym_results)
`);postMessage({type:'results',results:JSON.parse(result)});}catch(e){postMessage({type:'error',message:String(e)});}};
