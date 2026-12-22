import { useEffect, useState } from "react";
import {
  getAdministrationRequestLoadError,
  getAdministrationRequestsFromLiferay,
} from "../api/requestsApi";
import useRequestActions from "./useRequestActions";

export default function useLiferayRequestList(type) {
  const actions = useRequestActions(type, []);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    getAdministrationRequestsFromLiferay(type, { signal: controller.signal })
      .then((requests) => {
        actions.setRequests(requests);
        setLoadError("");
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setLoadError(getAdministrationRequestLoadError(type, error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [type, actions.setRequests]);

  return { ...actions, isLoading, loadError };
}
