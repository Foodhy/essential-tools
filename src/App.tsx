import { BrowserRouter, Route, Routes } from 'react-router-dom'
import ToolGrid from './components/ToolGrid'
import PdfMerge from './tools/pdf-merge/PdfMerge'
import PdfSplit from './tools/pdf-split/PdfSplit'
import ImageConvert from './tools/image-convert/ImageConvert'
import ImageResize from './tools/image-resize/ImageResize'
import QrGenerate from './tools/qr-generate/QrGenerate'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ToolGrid />} />
        <Route path="/pdf/merge" element={<PdfMerge />} />
        <Route path="/pdf/split" element={<PdfSplit />} />
        <Route path="/image/convert" element={<ImageConvert />} />
        <Route path="/image/resize" element={<ImageResize />} />
        <Route path="/data/qr" element={<QrGenerate />} />
        <Route path="*" element={<ToolGrid />} />
      </Routes>
    </BrowserRouter>
  )
}
