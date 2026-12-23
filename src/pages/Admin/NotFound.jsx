import useAdminTitle from "@/ReuseComponets/Admin/common/useAdminTitle";
import { NotFoundState } from "@/ReuseComponets/Admin/common/States";

// Any /admin/* address that isn't a page.
export default function AdminNotFound() {
  useAdminTitle("Page not found");
  return (
    <NotFoundState
      className="mt-8"
      title="Page not found"
      description="The admin page you're looking for doesn't exist. Check the address, or head back to the dashboard."
      backTo="/admin/dashboard"
      backLabel="Back to dashboard"
    />
  );
}
