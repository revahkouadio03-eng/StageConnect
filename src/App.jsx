import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import RequireRole from './components/RequireRole.jsx';
import Home from './pages/Home.jsx';
import OffreDetail from './pages/OffreDetail.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import StudentCandidatures from './pages/StudentCandidatures.jsx';
import CompanyDashboard from './pages/CompanyDashboard.jsx';
import OffreForm from './pages/OffreForm.jsx';
import CompanyCandidatures from './pages/CompanyCandidatures.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="offre/:id" element={<OffreDetail />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />

        <Route path="student/candidatures" element={<RequireRole role="etudiant"><StudentCandidatures /></RequireRole>} />

        <Route path="company" element={<RequireRole role="entreprise"><CompanyDashboard /></RequireRole>} />
        <Route path="company/offre/nouvelle" element={<RequireRole role="entreprise"><OffreForm /></RequireRole>} />
        <Route path="company/offre/:id/modifier" element={<RequireRole role="entreprise"><OffreForm /></RequireRole>} />
        <Route path="company/offre/:id/candidatures" element={<RequireRole role="entreprise"><CompanyCandidatures /></RequireRole>} />

        <Route path="admin" element={<RequireRole role="admin"><AdminDashboard /></RequireRole>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
