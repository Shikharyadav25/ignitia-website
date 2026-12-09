export const archiveUrl = "https://psitche.ac.in/AnnualEvents.php?title=ignitia&c=88";

export const festivalPhotos = {
  hero: { src: "/festival/stage.webp", alt: "Performers under amber and purple stage lights at IGNITIA" },
  campus: { src: "/festival/campus.webp", alt: "A crowd at an outdoor IGNITIA performance" },
  spotlight: "/festival/spotlight.webp",
};

const photos = {
  code: { src: "/festival/code-relay.webp", alt: "Sample photo of two students pair programming in a computer lab" },
  design: { src: "/festival/design-sprint.webp", alt: "Sample photo of students discussing interface sketches on a workshop board" },
  mic: { src: "/festival/demo-mic.webp", alt: "Illustration of a microphone in an amber spotlight" },
  music: { src: "/festival/demo-music.webp", alt: "Illustration of an acoustic guitarist on a small stage" },
  circuit: { src: "/festival/demo-circuit.webp", alt: "Illustration of a breadboard, wires and electronics tools" },
  stagecraft: { src: "/festival/demo-stagecraft.webp", alt: "Illustration of a technician adjusting a mixing console" },
};
type Photo = typeof photos.code;

const bySlug: Partial<Record<string, Photo>> = {
  "code-relay": photos.code,
  "design-sprint": photos.design,
  "open-mic": photos.mic,
  "acoustic-afternoon": photos.music,
  "circuit-lab": photos.circuit,
  "stagecraft-workshop": photos.stagecraft,
};
const byCategory: Partial<Record<string, Photo>> = {
  TECHNICAL: photos.code,
  WORKSHOP: photos.design,
  LITERARY: photos.mic,
  CULTURAL: photos.music,
};

export function eventPhoto(slug: string, category: string) {
  return bySlug[slug] ?? byCategory[category] ?? photos.mic;
}
