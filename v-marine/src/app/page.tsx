import SmoothScroll from "@/components/SmoothScroll";
import Preloader from "@/components/Preloader";
import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import Manifesto from "@/components/Manifesto";
import Fleet from "@/components/Fleet";
import Configurator from "@/components/Configurator";
import { Spaces, Shipyard, Delivered, Future, Clients, Event, Contact, Footer } from "@/components/Sections";

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <Preloader />
      <Nav />
      <main id="main">
        <Hero />
        <Manifesto />
        <Fleet />
        <Configurator />
        <Spaces />
        <Shipyard />
        <Delivered />
        <Future />
        <Clients />
        <Event />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
