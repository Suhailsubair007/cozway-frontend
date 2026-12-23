/* eslint-disable react/prop-types */
import { useState, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { ChevronDown, ChevronUp } from "lucide-react"
import { useDebounce } from "../Hooks/Debounce"
import {
  COLLAR_OPTIONS,
  COLOR_OPTIONS,
  FABRIC_OPTIONS,
  FIT_OPTIONS,
  PATTERN_OPTIONS,
  SLEEVE_OPTIONS,
} from "@/utils/productOptions"

// Filter groups after Category. `param` is the advanced-search query key.
const GROUPS = [
  { param: "fits", title: "Fit", options: FIT_OPTIONS.map(({ value }) => ({ value, label: value })) },
  { param: "sleeves", title: "Sleeve", options: SLEEVE_OPTIONS.map(({ value }) => ({ value, label: value })) },
  { param: "colors", title: "Colour", options: COLOR_OPTIONS },
  { param: "fabrics", title: "Fabric", options: FABRIC_OPTIONS },
  { param: "patterns", title: "Pattern", options: PATTERN_OPTIONS },
  { param: "collars", title: "Collar", options: COLLAR_OPTIONS },
]

const emptySelection = () =>
  Object.fromEntries(["categories", ...GROUPS.map((group) => group.param)].map((key) => [key, []]))

function FilterSection({ id, title, isOpen, onToggle, count, children }) {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={`filter-${id}`}
        className="flex justify-between items-center w-full text-left text-lg font-medium"
      >
        <span>
          {title}
          {count > 0 && (
            <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
              {count}
            </span>
          )}
        </span>
        {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
      </button>
      {isOpen && (
        <div id={`filter-${id}`} className="mt-2 space-y-2">
          {children}
        </div>
      )}
    </div>
  )
}

export const FilterSidebar = ({ className, categories, onFilterChange }) => {
  const [selected, setSelected] = useState(emptySelection)
  const [searchTerm, setSearchTerm] = useState("")
  const [openSections, setOpenSections] = useState({
    categories: true,
    fits: true,
    sleeves: true,
    colors: true,
  })

  //Debounce searching...
  const debouncedSearchTerm = useDebounce(searchTerm, 1000)

  const toggleValue = (key, value) => {
    setSelected((prev) => ({
      ...prev,
      [key]: prev[key].includes(value)
        ? prev[key].filter((item) => item !== value)
        : [...prev[key], value],
    }))
  }

  const toggleSection = (section) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }))
  }

  useEffect(() => {
    onFilterChange({
      ...Object.fromEntries(
        Object.entries(selected).map(([key, values]) => [key, values.join(",")])
      ),
      searchTerm: debouncedSearchTerm,
    })
  }, [selected, debouncedSearchTerm])

  const renderCheckbox = (key, value, label, swatch) => (
    <div key={value} className="flex items-center space-x-2">
      <Checkbox
        id={`${key}-${value}`}
        checked={selected[key].includes(value)}
        onCheckedChange={() => toggleValue(key, value)}
      />
      <label
        htmlFor={`${key}-${value}`}
        className="flex items-center gap-2 text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
      >
        {swatch && (
          <span
            className="inline-block h-4 w-4 rounded-full border border-gray-300"
            style={{ background: swatch }}
            aria-hidden="true"
          />
        )}
        {label}
      </label>
    </div>
  )

  return (
    <div className={`${className} flex flex-col space-y-6 p-4 bg-background rounded-lg shadow`}>
      <h2 className="text-2xl font-semibold">Filters</h2>

      <div>
        <h3 className="text-lg font-medium mb-2">Search</h3>
        <Input
          type="text"
          placeholder="Search products..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full"
        />
      </div>

      <div className="space-y-4">
        <FilterSection
          id="categories"
          title="Category"
          isOpen={Boolean(openSections.categories)}
          onToggle={() => toggleSection("categories")}
          count={selected.categories.length}
        >
          {categories.map((category) =>
            renderCheckbox("categories", category._id, category.name)
          )}
        </FilterSection>

        {GROUPS.map((group) => (
          <FilterSection
            key={group.param}
            id={group.param}
            title={group.title}
            isOpen={Boolean(openSections[group.param])}
            onToggle={() => toggleSection(group.param)}
            count={selected[group.param].length}
          >
            {group.options.map((option) =>
              renderCheckbox(group.param, option.value, option.label, option.swatch)
            )}
          </FilterSection>
        ))}
      </div>

      <Button
        onClick={() => {
          setSelected(emptySelection())
          setSearchTerm("")
        }}
        variant="outline"
        className="w-full"
      >
        Reset Filters
      </Button>
    </div>
  )
}
