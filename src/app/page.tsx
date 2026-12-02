import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Download,
  Repeat,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";

const FEATURES = [
  {
    icon: TrendingUp,
    title: "Control total",
    desc: "Visualiza ingresos, gastos y balance en tiempo real.",
    color: "#10b981",
  },
  {
    icon: BarChart3,
    title: "Reportes claros",
    desc: "Gráficos mensuales y anuales para entender tu dinero.",
    color: "#3b82f6",
  },
  {
    icon: Target,
    title: "Metas de ahorro",
    desc: "Define objetivos y sigue tu progreso quincena a quincena.",
    color: "#f59e0b",
  },
  {
    icon: Sparkles,
    title: "Asesor IA",
    desc: "Consejos personalizados basados en tus hábitos financieros.",
    color: "#8b5cf6",
  },
  {
    icon: Repeat,
    title: "Gastos recurrentes",
    desc: "Automatiza pagos fijos y nunca pierdas de vista tus compromisos.",
    color: "#ec4899",
  },
  {
    icon: Download,
    title: "Exporta tus datos",
    desc: "Descarga reportes en CSV o imprime en PDF cuando quieras.",
    color: "#06b6d4",
  },
] as const;

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Nexo — Finanzas Inteligentes",
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  inLanguage: "es",
  description:
    "Organiza ingresos, gastos, presupuestos y metas de ahorro en un solo lugar. Con inteligencia artificial que te guía hacia mejores decisiones.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
};

const LANDING_STYLES = `
  .landing-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1.25rem 3rem;
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 100;
    background: rgba(15, 15, 26, 0.85);
    backdrop-filter: blur(12px);
    border-bottom: 1px solid rgba(42, 42, 74, 0.5);
  }
  .landing-nav-link {
    text-decoration: none;
    font-size: 0.875rem;
  }
  .landing-hero {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 9rem 3rem 4rem;
    position: relative;
  }
  .landing-hero-glow {
    position: absolute;
    top: 10%;
    left: 50%;
    transform: translateX(-50%);
    width: 500px;
    height: 500px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(16, 185, 129, 0.12) 0%, transparent 70%);
    pointer-events: none;
  }
  .landing-hero-banner {
    width: 280px;
    margin-bottom: 2rem;
    border-radius: var(--radius-lg);
    overflow: hidden;
  }
  .landing-hero-title {
    font-size: 3rem;
    font-weight: 800;
    line-height: 1.15;
    max-width: 700px;
    margin-bottom: 1rem;
  }
  .landing-hero-desc {
    font-size: 1.15rem;
    color: var(--text-secondary);
    max-width: 520px;
    line-height: 1.6;
    margin-bottom: 2rem;
  }
  .landing-hero-cta {
    text-decoration: none;
    padding: 0.875rem 2rem;
    font-size: 1rem;
  }
  .landing-trust {
    display: flex;
    gap: 2rem;
    margin-top: 3rem;
    color: var(--text-secondary);
    font-size: 0.8rem;
    flex-wrap: wrap;
    justify-content: center;
  }
  .landing-features-section {
    padding: 3rem 3rem 5rem;
    max-width: 1000px;
    margin: 0 auto;
  }
  .landing-features-title {
    text-align: center;
    font-size: 1.75rem;
    font-weight: 700;
    margin-bottom: 0.5rem;
  }
  .landing-features-subtitle {
    text-align: center;
    color: var(--text-secondary);
    font-size: 0.95rem;
    max-width: 450px;
    margin: 0 auto 2.5rem;
  }
  .landing-features-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1.25rem;
  }
  .landing-feature-card {
    padding: 1.5rem;
    border-radius: var(--radius-md);
    background: var(--bg-secondary);
    border: 1px solid var(--border);
    transition: border-color 0.2s, transform 0.2s, box-shadow 0.2s;
  }
  .landing-feature-card:hover {
    border-color: var(--feature-color);
    transform: translateY(-4px);
    box-shadow: 0 8px 24px var(--feature-shadow);
  }
  .landing-cta-section {
    padding: 3rem 3rem 5rem;
    text-align: center;
  }
  .landing-cta-box {
    max-width: 550px;
    margin: 0 auto;
    padding: 3rem 2.5rem;
    border-radius: var(--radius-lg);
    background: linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(139, 92, 246, 0.1));
    border: 1px solid rgba(16, 185, 129, 0.2);
  }
  .landing-cta-heading {
    font-size: 1.5rem;
    font-weight: 700;
    margin-bottom: 0.5rem;
  }
  .landing-cta-text {
    color: var(--text-secondary);
    font-size: 0.95rem;
    margin-bottom: 1.5rem;
  }
  .landing-footer {
    padding: 2rem 3rem;
    border-top: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.75rem;
    font-size: 0.75rem;
    color: var(--text-secondary);
  }

  @media (max-width: 768px) {
    .landing-nav {
      padding: 1rem 1.25rem;
    }
    .landing-nav-link {
      font-size: 0.8rem;
    }
    .landing-hero {
      padding: 7rem 1.5rem 3rem;
    }
    .landing-hero-glow {
      width: 300px;
      height: 300px;
    }
    .landing-hero-banner {
      width: 180px;
      margin-bottom: 1.5rem;
    }
    .landing-hero-title {
      font-size: 1.75rem;
    }
    .landing-hero-desc {
      font-size: 0.95rem;
      margin-bottom: 1.5rem;
    }
    .landing-hero-cta {
      padding: 0.75rem 1.5rem;
      font-size: 0.9rem;
    }
    .landing-trust {
      gap: 1rem;
      margin-top: 2rem;
      font-size: 0.7rem;
    }
    .landing-features-section {
      padding: 2rem 1.25rem 3rem;
    }
    .landing-features-title {
      font-size: 1.25rem;
    }
    .landing-features-subtitle {
      font-size: 0.85rem;
      margin-bottom: 1.5rem;
    }
    .landing-features-grid {
      grid-template-columns: 1fr;
      gap: 0.75rem;
    }
    .landing-feature-card {
      padding: 1.25rem;
    }
    .landing-cta-section {
      padding: 2rem 1.25rem 3rem;
    }
    .landing-cta-box {
      padding: 2rem 1.5rem;
    }
    .landing-cta-heading {
      font-size: 1.15rem;
    }
    .landing-cta-text {
      font-size: 0.85rem;
    }
    .landing-footer {
      padding: 1.5rem 1.25rem;
    }
  }
`;

export default function LandingPage() {
  return (
    <div style={{ minHeight: "100vh", overflow: "hidden" }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <style dangerouslySetInnerHTML={{ __html: LANDING_STYLES }} />

      {/* Nav */}
      <nav className="landing-nav" aria-label="Navegación principal">
        <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: "var(--radius-sm)",
              overflow: "hidden",
              flexShrink: 0,
            }}
          >
            <Image
              src="/favicon.png"
              alt="Logo de Nexo"
              width={34}
              height={34}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
          <span style={{ fontWeight: 700, fontSize: "1.1rem" }}>Nexo</span>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <Link href="/login" className="btn btn-ghost btn-sm landing-nav-link">
            Iniciar sesión
          </Link>
          <Link href="/register" className="btn btn-primary btn-sm landing-nav-link">
            Registrarse
          </Link>
        </div>
      </nav>

      <main>
        {/* Hero */}
        <section className="landing-hero">
          <div className="landing-hero-glow" aria-hidden="true" />

          <div className="landing-fade-in landing-float landing-glow landing-hero-banner">
            <Image
              src="/landing.png"
              alt="Nexo — Panel de finanzas personales inteligentes"
              width={1024}
              height={559}
              priority
              sizes="(max-width: 768px) 180px, 280px"
              style={{ width: "100%", height: "auto", display: "block" }}
            />
          </div>

          <h1 className="landing-fade-in-d1 landing-hero-title">
            Tus finanzas,{" "}
            <span className="landing-gradient-text">bajo control</span>
          </h1>

          <p className="landing-fade-in-d2 landing-hero-desc">
            Organiza ingresos, gastos y metas de ahorro en un solo lugar.
            Con inteligencia artificial que te guía hacia mejores decisiones.
          </p>

          <div
            className="landing-fade-in-d3"
            style={{
              display: "flex",
              gap: "0.75rem",
              flexWrap: "wrap",
              justifyContent: "center",
            }}
          >
            <Link
              href="/register"
              className="btn btn-primary landing-hero-cta"
              style={{ fontWeight: 600 }}
            >
              Comenzar gratis <ArrowRight size={16} />
            </Link>
            <Link href="/login" className="btn btn-secondary landing-hero-cta">
              Ya tengo cuenta
            </Link>
          </div>

          {/* Trust badges */}
          <div className="landing-fade-in-d4 landing-trust">
            <span style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
              <Shield size={14} color="var(--accent)" /> 100% seguro
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
              <TrendingUp size={14} color="var(--accent)" /> Gratis para siempre
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
              <Sparkles size={14} color="var(--accent)" /> IA incluida
            </span>
          </div>
        </section>

        {/* Features */}
        <section className="landing-features-section">
          <h2 className="landing-fade-in-d3 landing-features-title">
            Todo lo que necesitas
          </h2>
          <p className="landing-fade-in-d4 landing-features-subtitle">
            Herramientas simples y poderosas para dominar tus finanzas personales.
          </p>

          <div className="landing-features-grid">
            {FEATURES.map((f, i) => (
              <div
                key={f.title}
                className={`landing-feature-card landing-fade-in-d${Math.min(i + 1, 6)}`}
                style={
                  {
                    "--feature-color": f.color,
                    "--feature-shadow": `${f.color}20`,
                  } as CSSProperties
                }
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: "var(--radius-sm)",
                    background: `${f.color}20`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "0.75rem",
                  }}
                >
                  <f.icon size={20} color={f.color} />
                </div>
                <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.375rem" }}>
                  {f.title}
                </h3>
                <p
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--text-secondary)",
                    lineHeight: 1.5,
                  }}
                >
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA final */}
        <section className="landing-cta-section">
          <div className="landing-fade-in landing-cta-box">
            <h2 className="landing-cta-heading">¿Listo para tomar el control?</h2>
            <p className="landing-cta-text">
              Crea tu cuenta en segundos. Sin tarjeta de crédito.
            </p>
            <Link
              href="/register"
              className="btn btn-primary"
              style={{
                textDecoration: "none",
                padding: "0.875rem 2rem",
                fontSize: "1rem",
                fontWeight: 600,
              }}
            >
              Crear cuenta gratis <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="landing-footer">
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <div style={{ width: 24, height: 24, borderRadius: 6, overflow: "hidden" }}>
            <Image
              src="/favicon.png"
              alt="Logo de Nexo"
              width={24}
              height={24}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
          <span>Nexo · Finanzas Inteligentes</span>
        </div>
        <span>© {new Date().getFullYear()} Nexo. Todos los derechos reservados.</span>
      </footer>
    </div>
  );
}
