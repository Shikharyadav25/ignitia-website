import Image from "next/image";
import { catalog, type Album } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const metadata = { title: "Gallery" };
const archive = "https://psitche.ac.in/AnnualEvents.php?title=ignitia&c=88";

export default async function Gallery() {
  const albums = await catalog<Album[]>("gallery").catch(() => null);
  return (
    <section className="inner">
      <h1>Past editions</h1>
      {albums?.map(album => <section key={album.slug}>
        <h2>{album.name}</h2>
        <ul className="gallery">{album.assets.map(asset => <li key={asset.id}><figure>
          <a href={asset.src}><Image unoptimized src={asset.thumbSrc} alt={asset.alt} width={asset.width} height={asset.height} /></a>
          {asset.caption && <figcaption>{asset.caption}</figcaption>}
        </figure></li>)}</ul>
      </section>)}
      <a className="button" href={archive}>View the PSIT photo archive <span aria-hidden="true">↗</span></a>
    </section>
  );
}
