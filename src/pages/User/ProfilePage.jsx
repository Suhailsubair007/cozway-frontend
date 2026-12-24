import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import UserProfileSidebar from "@/ReuseComponets/User/UserSidebar";
import { AccountSectionSkeleton } from "@/ReuseComponets/User/AccountSection";

// My account: the account navigation beside the current tab. It sits inside
// the store layout (site header and footer) and scrolls with the page.
const ProfilePage = () => (
  <div className="container mx-auto px-4 pb-16 pt-6 sm:px-6 lg:px-8">
    <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">My account</h1>
    <div className="mt-3 lg:mt-5 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
      <UserProfileSidebar />
      <div className="mt-6 min-w-0 lg:mt-0">
        {/* Tabs load on demand: only the tab area waits, the navigation stays. */}
        <Suspense fallback={<AccountSectionSkeleton />}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  </div>
);

export default ProfilePage;
