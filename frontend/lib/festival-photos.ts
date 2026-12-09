export const archiveUrl = "https://psitche.ac.in/AnnualEvents.php?title=ignitia&c=88";

const photos = {
  stage: { src: "/festival/stage.webp", alt: "Performers under amber and purple stage lights at Ignitia" },
  crowd: { src: "/festival/campus.webp", alt: "A crowd at an outdoor Ignitia performance" },
  code: { src: "/festival/code.webp", alt: "Students working at laptops during PSIT’s internal hackathon" },
  design: { src: "/festival/design.webp", alt: "Participants discussing a project during PSIT’s internal hackathon" },
  mic: { src: "/festival/mic.webp", alt: "A singer holding a microphone on the Ignitia stage" },
  music: { src: "/festival/music.webp", alt: "A guitarist performing at Ignitia" },
};

export const festivalPhotos = {
  hero: photos.stage,
  campus: photos.crowd,
  spotlight: "/festival/spotlight.webp",
};

export function eventPhoto(slug: string, category: string) {
  const events: Record<string, typeof photos.stage> = {
    "code-relay": photos.code,
    "design-sprint": photos.design,
    "open-mic": photos.mic,
    "acoustic-afternoon": photos.music,
  };
  const categories: Record<string, typeof photos.stage> = {
    TECHNICAL: photos.code,
    WORKSHOP: photos.design,
    LITERARY: photos.mic,
    CULTURAL: photos.music,
  };
  return events[slug] ?? categories[category] ?? photos.crowd;
}
