import Image from "next/image"

const communityPhotos = [
  {
    src: "/images/gnf-community-group.png",
    alt: "GNF members sharing ideas around a community table",
    title: "Stronger, together.",
    label: "OUR COMMUNITY",
    className: "community-photo-card community-photo-group",
  },
  {
    src: "/images/gnf-member-portrait.png",
    alt: "A smiling GNF member in a warm, natural portrait",
    title: "Every member matters.",
    label: "PEOPLE FIRST",
    className: "community-photo-card community-photo-member",
  },
  {
    src: "/images/gnf-office.png",
    alt: "A GNF team member welcoming a visitor at the community office",
    title: "Here when you need us.",
    label: "A WELCOMING SPACE",
    className: "community-photo-card community-photo-office",
  },
]

export function CommunityPhotoGallery() {
  return (
    <section className="section community-photo-section" aria-labelledby="community-photo-heading">
      <div className="wrap">
        <div className="community-photo-heading">
          <div>
            <span className="eyebrow">PEOPLE MAKE THE DIFFERENCE</span>
            <h2 id="community-photo-heading">A community built around <em>each other.</em></h2>
          </div>
          <p>Meet the people and places that make a thoughtful savings community feel like home.</p>
        </div>
        <div className="community-photo-grid">
          {communityPhotos.map((photo) => (
            <figure className={photo.className} key={photo.src}>
              <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 700px) 100vw, (max-width: 1000px) 50vw, 60vw" />
              <figcaption>
                <span>{photo.label}</span>
                <strong>{photo.title}</strong>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
