import { removeBackground as imglyRemove } from '@imgly/background-removal'

/**
 * Background removal via imgly's ISNet model. All assets (model chunks + ONNX
 * runtime) are self-hosted under /imgly — no external CDN — so it runs offline
 * after the first fetch is cached. Uses the smallest quantized model.
 */
export async function removeBackground(
  file: File | Blob,
  onProgress?: (ratio: number) => void,
): Promise<Blob> {
  return imglyRemove(file, {
    publicPath: `${location.origin}/imgly/`,
    model: 'isnet_quint8',
    output: { format: 'image/png' },
    progress: (_key, current, total) => {
      if (onProgress && total > 0) onProgress(current / total)
    },
  })
}
