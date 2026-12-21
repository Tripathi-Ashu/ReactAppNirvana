import { useEffect, useState } from "react";

export default function useLeads(fetchFunction, accountCode) {
  const [leads, setLeads] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadLeads() {
      setLoading(true);
      setError("");
      setLeads([]);
      setTotalElements(0);

      try {
        const response = await fetchFunction(accountCode);

        if (!active) return;

        const records = Array.isArray(response?.data)
          ? response.data
          : [];

        setLeads(records);
        setTotalElements(
          response?.totalElements ?? records.length
        );
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to fetch leads.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadLeads();

    return () => {
      active = false;
    };
  }, [fetchFunction, accountCode]);

  return {
  leads,
  totalElements,
  loading,
  error,
  setLeads,
  setTotalElements,
};
}