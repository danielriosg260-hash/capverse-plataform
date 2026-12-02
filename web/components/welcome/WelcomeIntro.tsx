import { WelcomeOverlay } from "./WelcomeOverlay";
import "./welcome.css";

export function WelcomeIntro({ images }: { images: readonly string[] }) {
  return images.length ? <WelcomeOverlay images={images} /> : null;
}
