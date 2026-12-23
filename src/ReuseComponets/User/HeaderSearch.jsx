/* eslint-disable react/prop-types */
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

// The site search: an icon in the header that opens a small search box. It
// opens the shop with ?q=…; on the shop itself it keeps the filters and sort
// already chosen.
export default function HeaderSearch({ className }) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const onShop = location.pathname === "/shop";

  const handleOpenChange = (next) => {
    // Start from the search already on screen, if any.
    if (next) setTerm(onShop ? new URLSearchParams(location.search).get("q") ?? "" : "");
    setOpen(next);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams(onShop ? location.search : "");
    const query = term.trim();
    if (query) params.set("q", query);
    else params.delete("q");
    params.delete("page");
    const search = params.toString();
    navigate(`/shop${search ? `?${search}` : ""}`);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Search"
          title="Search"
          className={cn(
            "inline-flex h-10 w-10 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 data-[state=open]:bg-muted data-[state=open]:text-foreground",
            className
          )}
        >
          <Search className="h-5 w-5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={12}
        className="w-[min(24rem,calc(100vw-2rem))] rounded-2xl p-2"
      >
        <form role="search" onSubmit={handleSubmit} className="flex items-center gap-2">
          <label htmlFor="site-search" className="sr-only">
            Search shirts
          </label>
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="site-search"
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search shirts"
              autoComplete="off"
              enterKeyHint="search"
              className="h-10 rounded-full border-0 bg-muted pl-10 shadow-none focus-visible:ring-1 [&::-webkit-search-cancel-button]:appearance-none"
            />
          </div>
          <Button type="submit" className="h-10 rounded-full px-4">
            Search
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}
