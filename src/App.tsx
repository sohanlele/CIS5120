import { useEffect } from 'react';
import { BrowserRouter, HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { StoreProvider } from './state/store';
import { useStore } from './state/useStore';
import { currentTourFor, tourPath } from './state/selectors';
import { Redirect } from './components/Redirect';
import { ApartmentPage } from './pages/apartment/ApartmentPage';
import { SearchPage } from './pages/search/SearchPage';
import { PlanPage } from './pages/plan/PlanPage';
import { RequestedPage } from './pages/RequestedPage';
import { ChatPage } from './pages/ChatPage';
import { LivePage } from './pages/live/LivePage';
import { EndedPage } from './pages/EndedPage';
import { ReviewOverview } from './pages/review/ReviewOverview';
import { RoomPage } from './pages/review/RoomPage';
import { MomentPage } from './pages/review/MomentPage';
import { ComparePicker } from './pages/compare/ComparePicker';
import { CompareTable } from './pages/compare/CompareTable';
import { EvidencePage } from './pages/compare/EvidencePage';
import { HelloWorld } from './pages/HelloWorld';
import { HelloStyles } from './pages/HelloStyles';
import { NotFound } from './pages/NotFound';
import { MyToursPage } from './pages/tours/MyToursPage';
import { ShortlistPage } from './pages/tours/ShortlistPage';

/** "My tours" goes wherever the Baltimore Ave tour currently is. */
function CurrentTour() {
  const { state } = useStore();
  const tour = currentTourFor(state, 'baltimore');
  return <Redirect to={tour ? tourPath(tour) : '/'} />;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// Static hosts without URL rewrites (e.g. a single-file preview) build with VITE_ROUTER=hash.
const useHashRouter = import.meta.env.VITE_ROUTER === 'hash';

export default function App() {
  const Router = useHashRouter ? HashRouter : BrowserRouter;
  return (
    <StoreProvider>
      <Router basename={useHashRouter ? undefined : import.meta.env.BASE_URL}>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<ApartmentPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/my-tour" element={<CurrentTour />} />
          <Route path="/tours" element={<MyToursPage />} />
          <Route path="/shortlist" element={<ShortlistPage />} />
          <Route path="/messages" element={<ChatPage />} />
          <Route path="/tours/:tourId/plan" element={<PlanPage />} />
          <Route path="/tours/:tourId/requested" element={<RequestedPage />} />
          <Route path="/tours/:tourId/live" element={<LivePage />} />
          <Route path="/tours/:tourId/ended" element={<EndedPage />} />
          <Route path="/tours/:tourId/review" element={<ReviewOverview />} />
          <Route path="/tours/:tourId/room/:roomId" element={<RoomPage />} />
          <Route path="/tours/:tourId/moment/:kind/:itemId" element={<MomentPage />} />
          <Route path="/compare" element={<ComparePicker />} />
          <Route path="/compare/view" element={<CompareTable />} />
          <Route path="/evidence/:evidenceId" element={<EvidencePage />} />
          <Route path="/hello-world" element={<HelloWorld />} />
          <Route path="/hello-styles" element={<HelloStyles />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </StoreProvider>
  );
}
