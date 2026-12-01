import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Automations from './pages/Automations'
import CustomerDetail from './pages/CustomerDetail'
import Customers from './pages/Customers'
import Dashboard from './pages/Dashboard'
import Invoices from './pages/Invoices'
import Pipeline from './pages/Pipeline'
import PublicQuote from './pages/PublicQuote'
import QuoteEditor from './pages/QuoteEditor'
import Quotes from './pages/Quotes'
import Schedule from './pages/Schedule'
import TechApp from './pages/TechApp'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="pipeline" element={<Pipeline />} />
          <Route path="customers" element={<Customers />} />
          <Route path="customers/:id" element={<CustomerDetail />} />
          <Route path="quotes" element={<Quotes />} />
          <Route path="quotes/new" element={<QuoteEditor />} />
          <Route path="quotes/:id" element={<QuoteEditor />} />
          <Route path="schedule" element={<Schedule />} />
          <Route path="invoices" element={<Invoices />} />
          <Route path="automations" element={<Automations />} />
        </Route>
        <Route path="tech" element={<TechApp />} />
        <Route path="q/:id" element={<PublicQuote />} />
      </Routes>
    </BrowserRouter>
  )
}
