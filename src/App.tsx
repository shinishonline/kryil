import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect, useRef, lazy, Suspense } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';

// Route components load on demand. The initial bundle was one 650 kB chunk,
// which is what Total Blocking Time was spent parsing. Home, Header and
// Footer stay eager so first paint is unchanged.
const Careers = lazy(() => import('./pages/Careers'));
const EnterpriseSolutions = lazy(() => import('./pages/services/EnterpriseSolutions'));
const ProfessionalServices = lazy(() => import('./pages/services/ProfessionalServices'));
const Cybersecurity = lazy(() => import('./pages/services/Cybersecurity'));
const InfrastructureAutomation = lazy(() => import('./pages/services/InfrastructureAutomation'));
const DatabaseServices = lazy(() => import('./pages/services/DatabaseServices'));
const AIMLServices = lazy(() => import('./pages/services/AIMLServices'));
const NextDOOH = lazy(() => import('./pages/products/NextDOOH'));
const Defense = lazy(() => import('./pages/Defense'));
const PrivacyPolicy = lazy(() => import('./pages/legal/PrivacyPolicy'));
const TermsOfUse = lazy(() => import('./pages/legal/TermsOfUse'));
const AntiSlaveryPolicy = lazy(() => import('./pages/legal/AntiSlaveryPolicy'));
const CarbonReductionPlan = lazy(() => import('./pages/legal/CarbonReductionPlan'));
const BrandRefresh = lazy(() => import('./pages/BrandRefresh'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogPost = lazy(() => import('./pages/BlogPost'));
const News = lazy(() => import('./pages/News'));
const NewsArticle = lazy(() => import('./pages/NewsArticle'));
const ChatBot = lazy(() => import('./components/ChatBot'));

// Page SEO data
interface PageSEO {
  title: string;
  description: string;
  keywords?: string;
  ogImage?: string;
}

const pageSEO: Record<string, PageSEO> = {
  '/': {
    title: 'KRYIL Infotech | Applied AI & Data Engineering | Bangalore',
    description: 'KRYIL Infotech builds production AI systems for Indian enterprises: deployed inside your own cloud or on your own hardware. Applied AI, data engineering and private LLM deployment from Bangalore.',
  },
  '/careers': {
    title: 'Careers | Join Our Team | KRYIL Infotech',
    description: 'Join KRYIL Infotech and work on production AI systems, data platforms and our own products. Explore career opportunities in Bangalore.',
  },
  '/blog': {
    title: 'Blog | Engineering Notes on AI & Data | KRYIL Infotech',
    description: 'Technical writing from the KRYIL engineering team on production AI, retrieval systems, private model deployment, data engineering and the things that did not work.',
  },
  '/news': {
    title: 'News & Updates | KRYIL Infotech',
    description: 'Latest news and updates from KRYIL Infotech - announcements, achievements, and industry insights.',
  },
  '/services/enterprise-solutions': {
    title: 'Enterprise Application Development | KRYIL Infotech',
    description: 'Custom enterprise applications built and run by the team that designs them: API and service architecture, integration with the systems you already run, and the data model underneath. Deployed in your cloud or ours.',
  },
  '/services/professional-services': {
    title: 'Engineering Consulting & Managed Services | KRYIL Infotech',
    description: 'Hands-on engineering help rather than slideware: architecture review, build-and-handover, and ongoing operation of the AI, data and cloud systems we deliver.',
  },
  '/services/cybersecurity': {
    title: 'Security Engineering | AI Security & DPDP | KRYIL Infotech',
    description: 'Threat modelling, secure architecture review, AI security and governance, and DPDP Act readiness. Security designed into the systems we build, not sold as a separate retainer.',
  },
  '/services/automation': {
    title: 'Infrastructure Automation & Cloud DevOps | KRYIL Infotech',
    description: 'Comprehensive infrastructure services and automation. Cloud migration, network architecture, CI/CD pipelines, Kubernetes, and Infrastructure as Code.',
  },
  '/services/database': {
    title: 'Data Engineering & Database Services | KRYIL Infotech',
    description: 'The data layer underneath production AI: pipelines, warehouse modelling, data quality, lineage and governance, plus day-to-day administration of PostgreSQL, SQL Server, Oracle and MongoDB.',
    keywords: 'data engineering services India, data pipelines, warehouse modelling, data quality, data lineage, database administration, PostgreSQL, pgvector',
  },
  '/services/aimlservices': {
    title: 'Private LLM Deployment & Applied AI | KRYIL Infotech',
    description: 'Applied AI engineering deployed inside your own cloud or on your own hardware: private and on-premise LLM deployment, retrieval over internal documents, document extraction, and computer-vision inspection. Built for DPDP-era data boundaries.',
    keywords: 'private LLM deployment, on-premise LLM, LLM in VPC, self-hosted LLM India, RAG retrieval system, document extraction, applied AI engineering, DPDP compliant AI',
  },
  '/defense': {
    title: 'Defense & Aerospace | UAV Systems | KRYIL Infotech',
    description: 'KRYIL Infotech defense and aerospace work: UAV systems for surveillance and reconnaissance, jet propulsion technology, and AI-coordinated autonomy for modern defense requirements.',
    keywords: 'defense technology India, UAV systems, unmanned aerial vehicles, aerospace engineering, surveillance drones, reconnaissance systems, jet propulsion, drone autonomy, AI defense systems',
  },
  '/products/nextdooh': {
    title: 'NextDOOH | Cloud Digital Signage | KRYIL Infotech',
    description: 'NextDOOH is a cloud-based digital signage platform for Android displays. Real-time content sync (<2s), multi-zone layouts, remote device management, and WebSocket-powered control. Manage unlimited screens from anywhere.',
    keywords: 'digital signage software, DOOH platform, digital out of home, Android TV signage, cloud signage, content management system, remote screen control, digital menu boards, retail displays, WebSocket sync, multi-zone layouts, kiosk mode',
    ogImage: 'https://www.kryil.com/nextdooh-og.png',
  },
  '/brand': {
    title: 'Our New Logo | Brand Update | KRYIL Infotech',
    description: 'KRYIL Infotech has refreshed its logo and colour system. The previous logo was in use through 8 July 2026; the new mark is effective from 9 July 2026. Download the approved brand assets.',
    keywords: 'KRYIL logo, KRYIL Infotech brand, new logo 2026, brand refresh, brand assets, logo download',
  },
  '/privacy-policy': {
    title: 'Privacy Policy | KRYIL Infotech',
    description: 'KRYIL Infotech privacy policy - how we collect, use, and protect your personal information.',
  },
  '/terms-of-use': {
    title: 'Terms of Use | KRYIL Infotech',
    description: 'Terms of use and service agreement for KRYIL Infotech website and services.',
  },
  '/anti-slavery-policy': {
    title: 'Anti-Slavery Policy | KRYIL Infotech',
    description: 'KRYIL Infotech anti-slavery and human trafficking policy statement.',
  },
  '/carbon-reduction-plan': {
    title: 'Carbon Reduction Plan | KRYIL Infotech',
    description: 'KRYIL Infotech carbon reduction plan and environmental sustainability commitment.',
  },
};

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

// Helper to update or create meta tag
function updateMetaTag(name: string, content: string, property?: boolean) {
  const attribute = property ? 'property' : 'name';
  let meta = document.querySelector(`meta[${attribute}="${name}"]`) as HTMLMetaElement;
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attribute, name);
    document.head.appendChild(meta);
  }
  meta.content = content;
}

// Helper to update canonical link
function updateCanonical(url: string) {
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = url;
}

// Component to handle hash scroll navigation and page SEO
function ScrollToHash() {
  const location = useLocation();
  // gtag('config') sends the first page_view itself; this guards against
  // counting the landing page twice.
  const isFirstRender = useRef(true);

  useEffect(() => {
    // Get SEO data for current route.
    // The site is served at trailing-slash URLs (/defense/), and GitHub Pages
    // 301s the bare path to them, so location.pathname almost always ends in a
    // slash. The keys here do not, and basePath kept the slash too, so every
    // page fell through to the generic fallback and React overwrote the correct
    // prerendered title a moment after load. Normalise before looking up.
    const path = location.pathname.replace(/\/+$/, '') || '/';
    const basePath = path.split('/').slice(0, 3).join('/');
    const seo = pageSEO[path] || pageSEO[basePath] || {
      title: 'KRYIL Infotech',
      description: 'KRYIL Infotech: applied AI and data engineering for Indian enterprises. Bangalore, India.',
    };

    // Set document title
    document.title = seo.title;

    // Update meta description
    updateMetaTag('description', seo.description);

    // Update keywords if provided
    if (seo.keywords) {
      updateMetaTag('keywords', seo.keywords);
    }

    // GitHub Pages serves each prerendered route at its trailing-slash URL and 301s the
    // bare path to it, so the canonical must carry the slash or it points at a redirect.
    const canonicalPath =
      location.pathname === '/' ? '/' : location.pathname.replace(/\/?$/, '/');
    const canonicalUrl = `https://www.kryil.com${canonicalPath}`;

    // Update Open Graph tags
    updateMetaTag('og:title', seo.title, true);
    updateMetaTag('og:description', seo.description, true);
    updateMetaTag('og:url', canonicalUrl, true);
    if (seo.ogImage) {
      updateMetaTag('og:image', seo.ogImage, true);
    }

    // Update Twitter tags
    updateMetaTag('twitter:title', seo.title);
    updateMetaTag('twitter:description', seo.description);
    updateMetaTag('twitter:url', canonicalUrl);

    // Update canonical URL
    updateCanonical(canonicalUrl);

    // Scroll to top on route change
    window.scrollTo(0, 0);

    // Handle hash navigation
    if (location.hash) {
      const element = document.querySelector(location.hash);
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    }

    // GA4 counts one page_view per document load, so in a router app every
    // navigation after the first went unrecorded: a visitor reading five
    // pages registered as one. Fire it here, after the title and canonical
    // are set, so the hit carries the new page's details rather than the
    // previous one's.
    //
    // The first run is skipped: gtag('config') already sent that page_view,
    // and sending again would double-count every landing page.
    //
    // page_location uses the canonical URL, not window.location.href, because
    // the router pushes '/defense' while the site serves '/defense/'. Without
    // this the two would appear as separate pages in every report.
    //
    // No send_to: the event reaches every configured property.
    if (isFirstRender.current) {
      isFirstRender.current = false;
    } else if (typeof window.gtag === 'function') {
      window.gtag('event', 'page_view', {
        page_title: seo.title,
        page_location: canonicalUrl,
        page_path: canonicalPath,
      });
    }
  }, [location]);

  return null;
}

function App() {
  return (
    <Router>
      <ScrollToHash />
      {/* Skip to main content link for accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-[#dff140] focus:text-black focus:rounded-lg focus:font-semibold"
      >
        Skip to main content
      </a>
      <div className="min-h-screen bg-[#f1f0ea]">
        <Header />
        <main id="main-content" className="pt-24">
          {/* min-h reserves the viewport while a route chunk loads, so
              code-splitting does not introduce layout shift. CLS is 0
              today and must stay there. */}
          <Suspense fallback={<div className="min-h-screen bg-[#f1f0ea]" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/careers" element={<Careers />} />
            <Route path="/defense" element={<Defense />} />
            <Route path="/services/enterprise-solutions" element={<EnterpriseSolutions />} />
            <Route path="/services/professional-services" element={<ProfessionalServices />} />
            <Route path="/services/aimlservices" element={<AIMLServices />} />
            <Route path="/services/cybersecurity" element={<Cybersecurity />} />
            <Route path="/services/automation" element={<InfrastructureAutomation />} />
            <Route path="/services/database" element={<DatabaseServices />} />
            {/* Products */}
            {/* Avionix was decommissioned as a product. The redirect keeps
                already-indexed URLs alive; the page itself has been removed. */}
            <Route path="/products/avionix" element={<Navigate to="/" replace />} />
            <Route path="/products/nextdooh" element={<NextDOOH />} />
            {/* Brand */}
            <Route path="/brand" element={<BrandRefresh />} />
            {/* Blog & News */}
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="/news" element={<News />} />
            <Route path="/news/:slug" element={<NewsArticle />} />
            {/* Legal Pages */}
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms-of-use" element={<TermsOfUse />} />
            <Route path="/anti-slavery-policy" element={<AntiSlaveryPolicy />} />
                        <Route path="/carbon-reduction-plan" element={<CarbonReductionPlan />} />
          </Routes>
          </Suspense>
        </main>
        <Footer />
        <Suspense fallback={null}>
          <ChatBot />
        </Suspense>
      </div>
    </Router>
  );
}

export default App;
