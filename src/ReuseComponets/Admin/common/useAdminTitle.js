import { useEffect } from "react";

// Sets the browser tab title for an admin page, e.g. "Orders · Cozway Admin".
export default function useAdminTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Cozway Admin` : "Cozway Admin";
  }, [title]);
}
