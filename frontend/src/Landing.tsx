import { Link } from "react-router-dom";
import { useContext } from "react";
import {
  ArrowRight,
  Ticket,
  ShieldCheck,
  Shuffle,
  Heart,
  UsersRound,
  RefreshCw,
  Snowflake,
} from "lucide-react";
import { Session, Logo, ThemeToggle } from "./ui";
function Navbar() {
  const { user } = useContext(Session);
  return (
    <header className="between">
      <Logo />
      <nav className="row">
        <a href="#home">Home</a>
        <a href="#features">Features</a>
        <a href="#how">How It Works</a>
        <a href="#about">About</a>
      </nav>
      <div className="row">
        <ThemeToggle />
        <Link className="btn" to={user ? "/dashboard" : "/login"}>
          {user ? "Dashboard" : "Login"} <ArrowRight />
        </Link>
      </div>
    </header>
  );
}
export default function Landing() {
  return (
    <div className="landing" id="home">
      <Navbar />
      <main>
        <section className="hero">
          <div>
            <small>
              <Snowflake /> THE SECRET SANTA ORGANIZER
            </small>
            <h1>
              Secret Santa,
              <br />
              <em>Without</em> the
              <br />
              Chaos<span>.</span>
            </h1>
            <p>
              Bring your people together, wherever they are. Smart matching,
              private wishlists, and a plan for last-minute changes.
            </p>
            <div className="row">
              <Link className="btn" to="/create">
                Create an Exchange <ArrowRight />
              </Link>
              <Link className="btn outline" to="/join">
                <Ticket />
                Join an Exchange
              </Link>
            </div>
            <div className="trust">
              <ShieldCheck /> Private by design. Even for organizers.
            </div>
          </div>
          <div className="art">
            <img
              src="/gift.svg"
              alt="Evergreen, cranberry and ivory gifts tied in gold ribbon among pine sprigs"
            />
            {Array.from({ length: 26 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37) % 100) + "%",
                  animationDelay: -i * 0.7 + "s",
                }}
              />
            ))}
          </div>
        </section>
        <section id="features">
          <small>THE GOOD STUFF</small>
          <h2>Everything but the wrapping.</h2>
          <div className="gridCards">
            {(
              [
                [
                  Shuffle,
                  "Smart matching",
                  "Draw names without self-matches, even across cities.",
                ],
                [
                  UsersRound,
                  "Restricted pairs",
                  "Keep partners apart with one-way or mutual rules.",
                ],
                [
                  Heart,
                  "Private wishlists",
                  "Share ideas and preferences only with your Santa.",
                ],
                [
                  RefreshCw,
                  "Dropout recovery",
                  "Keep as many original matches as possible if someone leaves.",
                ],
              ] as const
            ).map(([Icon, title, text]) => (
              <article key={title} className="card">
                <Icon />
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="how">
          <h2>How it works</h2>
          <div className="gridCards">
            {[
              "Set a budget, date and gift rules.",
              "Invite your group with a private code.",
              "Draw names and reveal only your recipient.",
            ].map((t, i) => (
              <article key={t}>
                <small>0{i + 1}</small>
                <h3>{t}</h3>
              </article>
            ))}
          </div>
        </section>
        <section id="about">
          <h2>Keep the secret. Save the surprise.</h2>
          <p>
            SantaSync lets organizers track group progress without seeing the
            draw. Your wishlist is for you and your assigned giver.
          </p>
          <h3>Someone can’t make it?</h3>
          <p>
            Review their request and start recovery. The server checks
            restrictions and purchased gifts, then reports how many matches
            stayed intact. Only affected givers receive private updates.
          </p>
        </section>
        <section>
          <h2>Frequently asked questions</h2>
          {[
            [
              "How do I join?",
              "Sign in and enter the invitation code from your organizer.",
            ],
            [
              "Can I change my wishlist?",
              "Yes. Open My Wishlist, choose your exchange and edit your ideas.",
            ],
            [
              "What if a draw is impossible?",
              "The organizer can remove restrictions or invite more people before trying again.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>
      <footer className="between">
        <Logo />
        Keep the secret. Save the surprise.
      </footer>
    </div>
  );
}
