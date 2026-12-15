import { useState } from "react";
import { useNavigate } from "react-router";
import DeleteEntryDialog from "../components/DeleteEntryDialog";
import PermissionsDialog from "../components/PermissionsDialog";
import {
  deleteAdministrationRequest,
  getAdministrationPermissions,
  getAdministrationRequests,
  saveAdministrationPermissions,
} from "../requestStore";

const listPaths = {
  affiliate: "/administration/affiliate-requests",
  collaboration: "/administration/collaboration-requests",
  contact: "/administration/contact-requests",
  demo: "/administration/demo-requests",
  "user-feedback": "/administration/user-feedback-requests",
};

export default function useRequestActions(type, initialRequests) {
  const navigate = useNavigate();
  const [requests, setRequests] = useState(() => getAdministrationRequests(type, initialRequests));
  const [openMenu, setOpenMenu] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [permissionsTarget, setPermissionsTarget] = useState(null);

  function toggleMenu(id) {
    setOpenMenu((current) => (current === id ? null : id));
  }

  function viewRequest(request) {
    setOpenMenu(null);
    navigate(`/administration/requests/${type}/${encodeURIComponent(request.id)}`, { state: { request } });
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    deleteAdministrationRequest(type, deleteTarget.id);
    setRequests((current) => current.filter((request) => request.id !== deleteTarget.id));
    setDeleteTarget(null);
  }

  const dialogs = (
    <>
      {deleteTarget && (
        <DeleteEntryDialog onCancel={() => setDeleteTarget(null)} onConfirm={confirmDelete} />
      )}
      {permissionsTarget && (
        <PermissionsDialog
          initialPermissions={getAdministrationPermissions(type, permissionsTarget.id)}
          onCancel={() => setPermissionsTarget(null)}
          onSave={(permissions) => {
            saveAdministrationPermissions(type, permissionsTarget.id, permissions);
            setPermissionsTarget(null);
          }}
        />
      )}
    </>
  );

  return {
    requests,
    setRequests,
    openMenu,
    toggleMenu,
    viewRequest,
    askToDelete: (request) => {
      setOpenMenu(null);
      setDeleteTarget(request);
    },
    openPermissions: (request) => {
      setOpenMenu(null);
      setPermissionsTarget(request);
    },
    dialogs,
    listPath: listPaths[type],
  };
}
