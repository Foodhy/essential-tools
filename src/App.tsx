import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import ToolGrid from './components/ToolGrid'
import PdfMerge from './tools/pdf-merge/PdfMerge'
import PdfSplit from './tools/pdf-split/PdfSplit'
import PdfToImages from './tools/pdf-to-images/PdfToImages'
import ImagesToPdf from './tools/images-to-pdf/ImagesToPdf'
import ImageConvert from './tools/image-convert/ImageConvert'
import ImageResize from './tools/image-resize/ImageResize'
import OcrTool from './tools/ocr/OcrTool'
import BgRemove from './tools/bg-remove/BgRemove'
import ImageUpscale from './tools/image-upscale/ImageUpscale'
import QrGenerate from './tools/qr-generate/QrGenerate'
import HashTool from './tools/hash/HashTool'
import Base64Tool from './tools/base64/Base64Tool'
import JsonFormat from './tools/json-format/JsonFormat'
import TextCase from './tools/text-case/TextCase'
import UuidTool from './tools/uuid/UuidTool'
import ExtractAudio from './tools/extract-audio/ExtractAudio'
import AvConvert from './tools/av-convert/AvConvert'
import VideoTrim from './tools/video-trim/VideoTrim'
import VideoToGif from './tools/video-to-gif/VideoToGif'
import ImageRotate from './tools/image-rotate/ImageRotate'
import PdfRotate from './tools/pdf-rotate/PdfRotate'
import PasswordTool from './tools/password/PasswordTool'
import CsvJson from './tools/csv-json/CsvJson'
import TextDiff from './tools/text-diff/TextDiff'
import ColorTool from './tools/color/ColorTool'
import WordCount from './tools/word-count/WordCount'
import Timestamp from './tools/timestamp/Timestamp'
import PdfWatermark from './tools/pdf-watermark/PdfWatermark'
import PdfPageNumbers from './tools/pdf-page-numbers/PdfPageNumbers'
import PdfOrganize from './tools/pdf-organize/PdfOrganize'
import ImageCrop from './tools/image-crop/ImageCrop'
import ImageWatermark from './tools/image-watermark/ImageWatermark'
import ExifTool from './tools/exif/ExifTool'
import AudioConvert from './tools/audio-convert/AudioConvert'
import AudioTrim from './tools/audio-trim/AudioTrim'
import VideoCompress from './tools/video-compress/VideoCompress'
import ExtractFrames from './tools/extract-frames/ExtractFrames'
import JwtDecoder from './tools/jwt/JwtDecoder'
import RegexTester from './tools/regex/RegexTester'
import EncodeTool from './tools/encode/EncodeTool'
import NumberBase from './tools/number-base/NumberBase'
import LoremIpsum from './tools/lorem/LoremIpsum'
import PdfCompress from './tools/pdf-compress/PdfCompress'
import QrRead from './tools/qr-read/QrRead'
import MarkdownTool from './tools/markdown/MarkdownTool'
import WifiQr from './tools/wifi-qr/WifiQr'
import ColorPalette from './tools/color-palette/ColorPalette'
import BatchConvert from './tools/batch-convert/BatchConvert'
import PdfToWord from './tools/pdf-to-word/PdfToWord'
import PdfToText from './tools/pdf-to-text/PdfToText'
import WordView from './tools/word-view/WordView'
import AsciiArt from './tools/ascii-art/AsciiArt'
import SpreadsheetView from './tools/spreadsheet/SpreadsheetView'
import HtmlMarkdown from './tools/html-markdown/HtmlMarkdown'
import Barcode from './tools/barcode/Barcode'
import Favicon from './tools/favicon/Favicon'
import Waveform from './tools/waveform/Waveform'

import CssGradient from './tools/css-gradient/CssGradient'
import CronBuilder from './tools/cron/CronBuilder'

// Lazy-loaded so heavy editor / formatter deps (CodeMirror, Prettier) land in
// their own chunks and keep the main bundle under the PWA precache size limit.
const Playground = lazy(() => import('./tools/playground/Playground'))
const Formatter = lazy(() => import('./tools/formatter/Formatter'))
const JsonDiff = lazy(() => import('./tools/json-diff/JsonDiff'))
const JsonToTs = lazy(() => import('./tools/json-to-ts/JsonToTs'))
const JsonYaml = lazy(() => import('./tools/json-yaml/JsonYaml'))
const JsonToon = lazy(() => import('./tools/json-toon/JsonToon'))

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
        <Route path="/image/ocr" element={<OcrTool />} />
        <Route path="/image/bg-remove" element={<BgRemove />} />
        <Route path="/image/upscale" element={<ImageUpscale />} />
        <Route path="/data/qr" element={<QrGenerate />} />
        <Route path="/data/hash" element={<HashTool />} />
        <Route path="/data/base64" element={<Base64Tool />} />
        <Route path="/data/json" element={<JsonFormat />} />
        <Route path="/data/text-case" element={<TextCase />} />
        <Route path="/data/uuid" element={<UuidTool />} />
        <Route path="/av/extract-audio" element={<ExtractAudio />} />
        <Route path="/av/convert" element={<AvConvert />} />
        <Route path="/av/trim" element={<VideoTrim />} />
        <Route path="/av/to-gif" element={<VideoToGif />} />
        <Route path="/image/rotate" element={<ImageRotate />} />
        <Route path="/pdf/rotate" element={<PdfRotate />} />
        <Route path="/data/password" element={<PasswordTool />} />
        <Route path="/data/csv-json" element={<CsvJson />} />
        <Route path="/data/diff" element={<TextDiff />} />
        <Route path="/data/color" element={<ColorTool />} />
        <Route path="/data/word-count" element={<WordCount />} />
        <Route path="/data/timestamp" element={<Timestamp />} />
        <Route path="/pdf/watermark" element={<PdfWatermark />} />
        <Route path="/pdf/page-numbers" element={<PdfPageNumbers />} />
        <Route path="/pdf/organize" element={<PdfOrganize />} />
        <Route path="/image/crop" element={<ImageCrop />} />
        <Route path="/image/watermark" element={<ImageWatermark />} />
        <Route path="/image/exif" element={<ExifTool />} />
        <Route path="/av/audio-convert" element={<AudioConvert />} />
        <Route path="/av/audio-trim" element={<AudioTrim />} />
        <Route path="/av/compress" element={<VideoCompress />} />
        <Route path="/av/frames" element={<ExtractFrames />} />
        <Route path="/data/jwt" element={<JwtDecoder />} />
        <Route path="/data/regex" element={<RegexTester />} />
        <Route path="/data/encode" element={<EncodeTool />} />
        <Route path="/data/number-base" element={<NumberBase />} />
        <Route path="/data/lorem" element={<LoremIpsum />} />
        <Route path="/pdf/compress" element={<PdfCompress />} />
        <Route path="/data/qr-read" element={<QrRead />} />
        <Route path="/data/markdown" element={<MarkdownTool />} />
        <Route path="/data/wifi-qr" element={<WifiQr />} />
        <Route path="/image/palette" element={<ColorPalette />} />
        <Route path="/image/batch-convert" element={<BatchConvert />} />
        <Route path="/pdf/to-word" element={<PdfToWord />} />
        <Route path="/pdf/to-text" element={<PdfToText />} />
        <Route path="/pdf/word-view" element={<WordView />} />
        <Route path="/image/ascii" element={<AsciiArt />} />
        <Route path="/data/spreadsheet" element={<SpreadsheetView />} />
        <Route path="/data/html-markdown" element={<HtmlMarkdown />} />
        <Route path="/data/barcode" element={<Barcode />} />
        <Route path="/image/favicon" element={<Favicon />} />
        <Route path="/av/waveform" element={<Waveform />} />
        <Route
          path="/data/playground"
          element={
            <Suspense fallback={<div className="p-8 text-gray-400">Loading…</div>}>
              <Playground />
            </Suspense>
          }
        />
        <Route
          path="/dev/json-diff"
          element={
            <Suspense fallback={<div className="p-8 text-gray-400">Loading…</div>}>
              <JsonDiff />
            </Suspense>
          }
        />
        <Route
          path="/dev/json-to-ts"
          element={
            <Suspense fallback={<div className="p-8 text-gray-400">Loading…</div>}>
              <JsonToTs />
            </Suspense>
          }
        />
        <Route
          path="/dev/json-yaml"
          element={
            <Suspense fallback={<div className="p-8 text-gray-400">Loading…</div>}>
              <JsonYaml />
            </Suspense>
          }
        />
        <Route
          path="/dev/json-toon"
          element={
            <Suspense fallback={<div className="p-8 text-gray-400">Loading…</div>}>
              <JsonToon />
            </Suspense>
          }
        />
        <Route path="/dev/css-gradient" element={<CssGradient />} />
        <Route path="/dev/cron" element={<CronBuilder />} />
        <Route
          path="/dev/formatter"
          element={
            <Suspense fallback={<div className="p-8 text-gray-400">Loading…</div>}>
              <Formatter />
            </Suspense>
          }
        />
        <Route path="*" element={<ToolGrid />} />
      </Routes>
    </BrowserRouter>
  )
}
