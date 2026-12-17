
import { NavBar } from './components/Navbar.jsx';
import { HeroSection } from './pages/Hero.jsx';
import CursorGrid from './components/CursorGrid/Cursor.jsx';

export default function App() {
    return (
        <CursorGrid
            cellSize={60}
            color="#FF7518"
            gridColor="#292638"
            highlight="area"
            gridStyle="lines"
            radius={140}
            holdTime={400}
            fadeDuration={800}
            fillOpacity={0.06}
            gridOpacity={.22}
            spotlight={0.6}
            clickPulse
            style={{ minHeight: '100vh' }}
        >
            <NavBar />
            <HeroSection />
        </CursorGrid>
    );
}
