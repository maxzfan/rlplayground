import source from '@micropython/micropython-webassembly-pyscript/micropython.mjs?raw'
import wasm from '@micropython/micropython-webassembly-pyscript/micropython.wasm?url'

// A disposable worker in a sandboxed frame keeps experiments apart from the
// editor, its cookies and local storage. No user programs are sent to the server.
const task = `
self.onmessage=async ({data:{program,bytes}})=>{
 const output=[]
 try{
 const url=URL.createObjectURL(new Blob([bytes],{type:'application/wasm'}))
 const write=s=>{if(output.length<80)output.push(String(s).slice(0,512))}
 const py=await loadMicroPython({url,stdout:write,stderr:write})
 py.runPython(program)
 const json=py.globals.get('_output')
 if(typeof json!=='string'||json.length>64000)throw Error('Output is too large.')
 postMessage({out:JSON.parse(json),log:output.join('\\n')})
 }catch(e){postMessage({error:String(e).slice(0,1200)})}
}
`
function sandbox() {
  let worker, link
  onmessage = (e) => {
    if (e.source !== parent) return
    const { source, program, bytes } = e.data
    try {
      link = URL.createObjectURL(
        new Blob([source], { type: 'text/javascript' }),
      )
      worker = new Worker(link)
      worker.onmessage = (event) => {
        parent.postMessage(event.data, '*')
        worker.terminate()
      }
      worker.onerror = (event) =>
        parent.postMessage(
          { error: event.message || 'Python could not start.' },
          '*',
        )
      worker.postMessage({ program, bytes })
    } catch (e) {
      parent.postMessage({ error: String(e) }, '*')
    }
  }
}
let binary
export async function calculate(code, args) {
  binary ??= fetch(wasm).then((r) => r.arrayBuffer())
  const bytes = await binary
  const program =
    code +
    '\nimport json as _json\n_output=_json.dumps([solve(*_a) for _a in ' +
    JSON.stringify(args) +
    '])'
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe')
    frame.hidden = true
    frame.setAttribute('sandbox', 'allow-scripts')
    const timer = setTimeout(
      () =>
        finish({
          error: 'Run stopped after 5 seconds. Check loops and try again.',
        }),
      5000,
    )
    function receive(e) {
      if (e.source === frame.contentWindow) finish(e.data)
    }
    function finish(data) {
      clearTimeout(timer)
      window.removeEventListener('message', receive)
      frame.remove()
      if (typeof data?.error === 'string') return reject(Error(data.error))
      if (
        !Array.isArray(data?.out) ||
        data.out.length !== args.length ||
        !data.out.every(
          (pair) =>
            Array.isArray(pair) &&
            pair.length === 2 &&
            pair.every((v) => Number.isFinite(v) && Math.abs(v) < 1e10),
        )
      )
        return reject(
          Error('Return two finite numbers from solve for every input.'),
        )
      resolve({
        out: data.out,
        log: typeof data.log === 'string' ? data.log.slice(0, 2500) : '',
      })
    }
    window.addEventListener('message', receive)
    frame.onload = () =>
      frame.contentWindow.postMessage(
        {
          source:
            source
              .replaceAll('import.meta.url', 'self.location.href')
              .replace('export default _createMicroPythonModule;', '')
              .replace('export async function', 'async function') +
            '\n' +
            task,
          bytes,
          program,
        },
        '*',
      )
    frame.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src blob:; connect-src blob:"><script>(${sandbox.toString()})()</script>`
    document.body.append(frame)
  })
}
