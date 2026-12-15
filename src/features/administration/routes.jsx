import AffiliateRequests from "./pages/AffiliateRequests";
import AddAffiliateRequest from "./pages/AddAffiliateRequest";
import DemoRequests from "./pages/DemoRequests";
import AddDemoRequest from "./pages/AddDemoRequest";
import CollaborationRequests from "./pages/CollaborationRequests";
import AddCollaborationRequest from "./pages/AddCollaborationRequest";
import ContactRequests from "./pages/ContactRequests";
import AddContactRequest from "./pages/AddContactRequest";
import UserFeedbackRequests from "./pages/UserFeedbackRequests";
import AddUserFeedbackRequest from "./pages/AddUserFeedbackRequest";
import ViewAdministrationRequest from "./pages/ViewAdministrationRequest";
import Emails from "./pages/Emails";

const administrationRoutes = [
  { path: "administration/affiliate-requests", element: <AffiliateRequests /> },
  { path: "administration/affiliate-requests/add-affiliate-request", element: <AddAffiliateRequest /> },
  { path: "administration/affiliate-requests/new", element: <AddAffiliateRequest /> },
  { path: "administration/demo-requests", element: <DemoRequests /> },
  { path: "administration/demo-requests/add-demo-request", element: <AddDemoRequest /> },
  { path: "administration/demo-requests/new", element: <AddDemoRequest /> },
  { path: "administration/collaboration-requests", element: <CollaborationRequests /> },
  { path: "administration/collaboration-requests/add-collaboration-request", element: <AddCollaborationRequest /> },
  { path: "administration/collaboration-requests/new", element: <AddCollaborationRequest /> },
  { path: "administration/contact-requests", element: <ContactRequests /> },
  { path: "administration/contact-requests/add-contact-request", element: <AddContactRequest /> },
  { path: "administration/contact-requests/new", element: <AddContactRequest /> },
  { path: "administration/user-feedback-requests", element: <UserFeedbackRequests /> },
  { path: "administration/user-feedback-requests/add-user-feedback-request", element: <AddUserFeedbackRequest /> },
  { path: "administration/user-feedback-requests/new", element: <AddUserFeedbackRequest /> },
  { path: "administration/requests/:requestType/:requestId", element: <ViewAdministrationRequest /> },
  { path: "administration/emails", element: <Emails /> },
];

export default administrationRoutes;
