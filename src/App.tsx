import { BrowserRouter, Route, Routes } from 'react-router-dom'
import ToolGrid from './components/ToolGrid'
import PdfMerge from './tools/pdf-merge/PdfMerge'
import PdfSplit from './tools/pdf-split/PdfSplit'
import PdfToImages from './tools/pdf-to-images/PdfToImages'
import ImagesToPdf from './tools/images-to-pdf/ImagesToPdf'
import ImageConvert from './tools/image-convert/ImageConvert'
import ImageResize from './tools/image-resize/ImageResize'
import QrGenerate from './tools/qr-generate/QrGenerate'
import ExtractAudio from './tools/extract-audio/ExtractAudio'
import AvConvert from './tools/av-convert/AvConvert'
import VideoTrim from './tools/video-trim/VideoTrim'
import VideoToGif from './tools/video-to-gif/VideoToGif'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ToolGrid />} />
        <Route path="/pdf/merge" element={<PdfMerge />} />
        <Route path="/pdf/split" element={<PdfSplit />} />
        <Route path="/pdf/to-images" element={<PdfToImages />} />
        <Route path="/pdf/from-images" element={<ImagesToPdf />} />
        <Route path="/image/convert" element={<ImageConvert />} />
        <Route path="/image/resize" element={<ImageResize />} />
        <Route path="/data/qr" element={<QrGenerate />} />
        <Route path="/av/extract-audio" element={<ExtractAudio />} />
        <Route path="/av/convert" element={<AvConvert />} />
        <Route path="/av/trim" element={<VideoTrim />} />
        <Route path="/av/to-gif" element={<VideoToGif />} />
        <Route path="*" element={<ToolGrid />} />
      </Routes>
    </BrowserRouter>
  )
}
