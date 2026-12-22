import AffiliateRequests from "./pages/AffiliateRequests";
import DemoRequests from "./pages/DemoRequests";
import CollaborationRequests from "./pages/CollaborationRequests";
import ContactRequests from "./pages/ContactRequests";
import UserFeedbackRequests from "./pages/UserFeedbackRequests";
import ViewAdministrationRequest from "./pages/ViewAdministrationRequest";
import Emails from "./pages/Emails";

const administrationRoutes = [
  { path: "administration/affiliate-requests", element: <AffiliateRequests /> },
  { path: "administration/demo-requests", element: <DemoRequests /> },
  { path: "administration/collaboration-requests", element: <CollaborationRequests /> },
  { path: "administration/contact-requests", element: <ContactRequests /> },
  { path: "administration/user-feedback-requests", element: <UserFeedbackRequests /> },
  { path: "administration/requests/:requestType/:requestId", element: <ViewAdministrationRequest /> },
  { path: "administration/emails", element: <Emails /> },
];

export default administrationRoutes;
