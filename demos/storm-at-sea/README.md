# Storm at Sea

Two models started from the same brief for a moonlit sailboat that goes from calm water into a storm. The top panel uses the revised Sonnet v2, and the bottom panel uses Gemini.

[Watch the 16-second comparison](https://raw.githubusercontent.com/dilemma017/ai-demos/main/demos/storm-at-sea/comparison.mp4) · [Shared original prompt](prompt.txt)

![Lantern-lit sailboats on two moonlit seas](preview.jpg)

| View | Model | Original HTML | Estimated API cost | Build time shown |
| --- | --- | --- | --- | --- |
| Top | Claude Sonnet 5.5 | [v2 shown in the video](claude-sonnet-5-5-v2.html) · [v1](claude-sonnet-5-5-v1.html) | $5.22 | ≈ 22.6 min |
| Bottom | Gemini 4 Neon High | [Gemini version](gemini-4-neon-high.html) | $2.62 | 18m 12s |

The [Sonnet v2 revision prompt](sonnet-v2-revision.md) asks for steadier rain and spray, a softer lantern reflection and changes to the foam. Gemini resumed after a usage limit with a [continuation prompt](gemini-continuation.txt). The figures in the comparison are estimates of API-equivalent cost.

## Quick start

Download any of the HTML files and open it directly in a modern browser with WebGL and Internet access. The files load Three.js r128 from cdnjs.

- Click or tap to trigger lightning. Hold to intensify the storm.
- Press **D** to start the 35-second scripted demo. Press **Esc** to stop it.
- The first interaction enables synthesized audio.

The comparison uses a quieter audio mix than the original scenes. Its cost and time labels are in [the overlay file](edit/storm-labels.ass).
