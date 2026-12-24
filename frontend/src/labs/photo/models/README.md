# Models that read a photographed report

| File | Model | Task |
| --- | --- | --- |
| `detection.onnx` | PP-OCRv6 tiny, detection | Finds the lines of text |
| `recognition.onnx` | PP-OCRv5 mobile, Cyrillic, recognition | Reads one line (Russian, Kazakh, English) |
| `characters.txt` | Dictionary of the recognition model | The first sign means "nothing", the space stands behind the last |

The models belong to [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) (Apache License 2.0).
The ONNX files come from
[ppu-paddle-ocr-models](https://github.com/PT-Perkasa-Pilar-Utama/ppu-paddle-ocr-models) and are unchanged.
They run in the browser of the visitor, so a photo is never sent.
