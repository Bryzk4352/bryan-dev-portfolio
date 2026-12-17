const profileURL = '../assets/me.png'
export function HeroSection() {
    return (
        <section id="hero">
            <div class="hero-text">
                <h3 className="aspiring-txt">Aspiring Software Engineer</h3>
                <h1 className="devName">Bryan Hinahon</h1>
                <p className="hero-tagline">
                    I Plan. I Build. <span>I Improve.</span>
                </p>
                <p className="hero-paragraph">I enjoy solving problems, exploring technologies, and turning ideas into working applications. </p>
            </div>

            <img className="profile" src={profileURL} alt="Profile of me"></img>
        </section>
    )
}