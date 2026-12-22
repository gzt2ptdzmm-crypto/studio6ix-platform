export class RequestBoundaryError extends Error {
  readonly status: number;
  constructor(message: string,status: number) {
    super(message); this.status = status;
  }
}
export const nativeOnlyPaths = new Set(["book","move","slots","manage","review","status","retry","export"]);
export function checkDeclaredLength(req: Request,maxBytes: number) {
  const header = req.headers.get("content-length");
  if (header === null) return;
  if (!/^\d+$/.test(header) || !Number.isSafeInteger(Number(header))) {
    throw new RequestBoundaryError("Malformed request length.",400);
  }
  if (Number(header) > maxBytes) throw new RequestBoundaryError("Request too large.",413);
}
export async function boundedBody(req: Request,maxBytes: number): Promise<Uint8Array<ArrayBuffer>> {
  checkDeclaredLength(req,maxBytes);
  if (!req.body) return new Uint8Array(0);
  const reader=req.body.getReader(), bytes=new Uint8Array(maxBytes);
  let size=0;
  try {
    for (;;) {
      const {done,value}=await reader.read();
      if (done) break;
      if (size+value.byteLength>maxBytes) {
        void reader.cancel().catch(()=>{});
        throw new RequestBoundaryError("Request too large.",413);
      }
      bytes.set(value,size); size+=value.byteLength;
    }
  } finally { reader.releaseLock(); }
  return bytes.subarray(0,size);
}
