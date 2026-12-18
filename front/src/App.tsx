import { Route, Routes } from 'react-router'
import Layout from './components/Layout'
import Home from './pages/Home'
import Contact from './pages/Contact'
import Search from './pages/Search'
import Lines from './pages/Lines'
import Live from './pages/Live'
import Line from './pages/Line'
import Stop from './pages/Stop'
import Timeline from './pages/Timeline'
import Trip from './pages/Trip'
import Journey from './pages/Journey'
import About from './pages/About'
import MobileApp from './pages/MobileApp'
import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Admin from './pages/Admin'
import NotFound from './components/NotFound'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="recherche" element={<Search />} />
        <Route path="rejoindre" element={<Search />} />
        <Route path="en-direct" element={<Live />} />
        <Route path="lignes" element={<Lines />} />
        <Route path="lignes/:slug" element={<Line />} />
        <Route path="arrets/:slug" element={<Stop />} />
        <Route path="trajet" element={<Trip />} />
        <Route path="trajets/:slug" element={<Journey />} />
        <Route path="application" element={<MobileApp />} />
        <Route path="parcours" element={<Timeline />} />
        <Route path="a-propos" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="connexion" element={<Login />} />
        <Route path="mot-de-passe-oublie" element={<ForgotPassword />} />
        <Route path="mot-de-passe/nouveau" element={<ResetPassword />} />
        <Route path="admin" element={<Admin />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
