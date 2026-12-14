import Foundation
import Vision

let image = URL(fileURLWithPath: CommandLine.arguments[1])
let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
request.usesLanguageCorrection = false
try VNImageRequestHandler(url: image, options: [:]).perform([request])
let words = (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: " ").lowercased()
guard words.contains("google"), words.contains("apple") else {
    print("::error::Missing sign-in controls in the iPhone screenshot. Inspect launch.png.")
    exit(1)
}
print("::notice::Vision verified both provider names in the iPhone screenshot.")
