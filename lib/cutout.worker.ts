import { cutout, keyOut, type Raster } from './cutout';

const page = self as unknown as { onmessage: (e: MessageEvent<Raster & { area?: Uint8Array; turn?: boolean }>) => void; postMessage: (m: unknown, transfer: Transferable[]) => void };
page.onmessage = ({ data }) => {
  const out = (data.turn && keyOut(data)) || cutout(data, data.area);
  page.postMessage(out, [out.data.buffer]);
};
