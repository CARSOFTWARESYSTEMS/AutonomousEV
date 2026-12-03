import Link from "next/link";
import galleryData from "@/data/workshop-gallery.json";
import FeaturedGallerySection from "./FeaturedGallerySection";
import GallerySection from "./GallerySection";
import { isFeaturedGallery } from "./galleryTypes";

export default function WorkshopGalleryPage() {
  return (
    <div style={{ paddingTop: "90px", minHeight: "100vh" }}>
      <section className="section">
        <div className="container">
          {/* Header */}
          <div style={{ marginBottom: "48px", textAlign: "center" }}>
            <h1 style={{ fontSize: "clamp(1.6rem, 5vw, 2.5rem)", fontWeight: 600, marginBottom: "12px" }}>
              <span style={{ color: "var(--accent-primary)" }}>EV Battery</span>{" "}
              &amp; <span style={{ color: "#4FC3F7" }}>CanSat Model Rocketry</span> Workshop Gallery
            </h1>
            <p style={{ fontSize: "1.1rem", color: "var(--text-secondary)", marginBottom: "28px" }}>
              A visual record of our hands-on EV Battery &amp; Autonomous Vehicle workshops.
            </p>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
              <Link
                href="/workshop"
                className="btn btn-primary"
                data-track-event="gallery_register_click"
              >
                Register for Next Workshop
              </Link>

              <a
                href="https://www.facebook.com/evsociety.org"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
                data-track-event="gallery_facebook_click"
              >
                Facebook
              </a>
              <a
                href="https://carsoftwaresystems.com/#testimonial"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
                data-track-event="gallery_events_click"
              >
                Gallery (Old)
              </a>
              <a
                href="https://www.youtube.com/@iTelematics/videos"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
                data-track-event="gallery_youtube_click"
              >
                YouTube
              </a>
              <a
                href="https://www.evsociety.org/projects/battery-safety-systems/candidates"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
                data-track-event="gallery_evsociety_click"
              >
                EV Society
              </a>
              <a
                href="https://www.evsociety.org/programs/inspace-model-rocketry-cansat/2026/gallery"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
                data-track-event="gallery_inspace_click"
              >
                IN-SPACe
              </a>
            </div>
          </div>

          {/* Sections */}
          <div style={{ display: "flex", flexDirection: "column", gap: "64px" }}>
            {galleryData.map((section) => {
              if (!section.items || section.items.length === 0) return null;
              if (isFeaturedGallery(section)) {
                return <FeaturedGallerySection key={section.sectionName} gallery={section} />;
              }
              return <GallerySection key={section.sectionName} gallery={section} />;
            })}
          </div>

          {/* Bottom CTA */}
          <div style={{ marginTop: "64px", textAlign: "center", paddingBottom: "40px" }}>
            <h2 style={{ fontSize: "1.6rem", fontWeight: 600, marginBottom: "20px" }}>
              Want to Join Our Next Workshop?
            </h2>
            <Link
              href="/workshop"
              className="btn btn-primary"
              style={{ padding: "0.8rem 2.5rem", fontSize: "1.1rem" }}
              data-track-event="gallery_bottom_cta_click"
            >
              Register Now
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
