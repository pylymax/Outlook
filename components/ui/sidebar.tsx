"use client"

import * as React from "react"
import Link from "next/link"
import { PanelLeft, Send } from "lucide-react"
import { Slot } from "@radix-ui/react-slot"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

type SidebarContext = {
  isCollapsed: boolean
  toggleSidebar: () => void
}

const SidebarContext = React.createContext<SidebarContext | null>(null)

export function useSidebar() {
  const context = React.useContext(SidebarContext)
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider")
  }
  return context
}

const SidebarProvider = ({ children }: { children: React.ReactNode }) => {
  // Load initial state from localStorage, default to false (expanded)
  const [isCollapsed, setIsCollapsed] = React.useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("sidebar-collapsed")
      return saved ? JSON.parse(saved) : false
    }
    return false
  })

  const toggleSidebar = () => {
    setIsCollapsed((prev: boolean) => {
      const newState = !prev
      // Persist state to localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem("sidebar-collapsed", JSON.stringify(newState))
      }
      return newState
    })
  }

  return (
    <SidebarContext.Provider value={{ isCollapsed, toggleSidebar }}>
      <TooltipProvider delayDuration={0}>{children}</TooltipProvider>
    </SidebarContext.Provider>
  )
}

const Sidebar = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    const { isCollapsed } = useSidebar()
    return (
      <div
        ref={ref}
        className={cn(
          "h-screen transition-all duration-300 ease-in-out bg-sidebar border-sidebar-border",
          isCollapsed ? "w-16" : "w-64",
          className,
        )}
        {...props}
      />
    )
  },
)
Sidebar.displayName = "Sidebar"

const SidebarHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    const { isCollapsed } = useSidebar()
    return (
      <div ref={ref} className={cn("flex h-20 items-center border-b border-gray-800 px-4", className)} {...props}>
        <div className="flex items-center gap-4">
          <Send className="h-8 w-8" />
          {!isCollapsed && (
            <div className="flex flex-col items-start">
              <h1 className="text-xl font-bold">Outlook</h1>
              <p className="text-xs text-muted-foreground">by Maxim Pylypiuk</p>
            </div>
          )}
        </div>
      </div>
    )
  },
)
SidebarHeader.displayName = "SidebarHeader"

const SidebarContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex-1 overflow-y-auto overflow-x-hidden", className)} {...props} />
  ),
)
SidebarContent.displayName = "SidebarContent"

const SidebarFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn("mt-auto border-t p-4", className)} {...props} />,
)
SidebarFooter.displayName = "SidebarFooter"

const SidebarTrigger = React.forwardRef<HTMLButtonElement, React.ComponentProps<typeof Button>>(
  ({ className, ...props }, ref) => {
    const { toggleSidebar } = useSidebar()
    return (
      <Button
        ref={ref}
        variant="ghost"
        size="icon"
        className={cn("rounded-full", className)}
        onClick={toggleSidebar}
        {...props}
      >
        <PanelLeft className="h-5 w-5" />
        <span className="sr-only">Toggle Sidebar</span>
      </Button>
    )
  },
)
SidebarTrigger.displayName = "SidebarTrigger"

const NavItem = React.forwardRef<
  HTMLAnchorElement,
  React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    icon: React.ElementType
    label: string
    isActive?: boolean
  }
>(({ icon: Icon, label, isActive, className, href, ...props }, ref) => {
  const { isCollapsed } = useSidebar()
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          href={href || "#"}
          ref={ref}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-foreground transition-all hover:text-muted-foreground hover:bg-accent",
            isActive && "bg-[hsl(var(--selected-bg))] text-[hsl(var(--background))]",
            className,
          )}
          {...props}
        >
          <Icon className="h-4 w-4" />
          {!isCollapsed && <span className="truncate">{label}</span>}
        </Link>
      </TooltipTrigger>
      {isCollapsed && <TooltipContent side="right">{label}</TooltipContent>}
    </Tooltip>
  )
})
NavItem.displayName = "NavItem"

const SidebarGroup = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn("flex flex-col gap-1 py-1", className)} {...props} />,
)
SidebarGroup.displayName = "SidebarGroup"

const SidebarGroupLabel = React.forwardRef<
  React.ElementRef<typeof Slot>,
  React.ComponentPropsWithoutRef<typeof Slot> & { asChild?: boolean }
>(({ className, asChild = false, children, ...props }, ref) => {
  const Comp = asChild ? Slot : "div"
  const { isCollapsed } = useSidebar()

  return (
    <Comp
      ref={ref}
      className={cn(
        "text-xs font-semibold uppercase tracking-wide text-muted-foreground px-3 py-2",
        isCollapsed && "hidden",
        className,
      )}
      {...props}
    >
      {children}
    </Comp>
  )
})
SidebarGroupLabel.displayName = "SidebarGroupLabel"

const SidebarGroupContent = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn("flex flex-col gap-1", className)} {...props} />,
)
SidebarGroupContent.displayName = "SidebarGroupContent"

const SidebarMenu = React.forwardRef<HTMLUListElement, React.ComponentPropsWithoutRef<"ul">>(
  ({ className, ...props }, ref) => <ul ref={ref} className={cn("flex flex-col gap-1", className)} {...props} />,
)
SidebarMenu.displayName = "SidebarMenu"

const SidebarMenuItem = React.forwardRef<HTMLLIElement, React.ComponentPropsWithoutRef<"li">>(
  ({ className, ...props }, ref) => (
    <li ref={ref} className={cn("group rounded-lg overflow-hidden", className)} {...props} />
  ),
)
SidebarMenuItem.displayName = "SidebarMenuItem"

const SidebarMenuButton = React.forwardRef<
  React.ElementRef<typeof Slot>,
  React.ComponentPropsWithoutRef<typeof Slot> & { asChild?: boolean; isActive?: boolean }
>(({ asChild = false, isActive = false, className, children, ...props }, ref) => {
  const Comp = asChild ? Slot : "div"
  const { isCollapsed } = useSidebar()

  return (
    <Comp
      ref={ref}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-1 text-foreground transition-colors hover:bg-accent hover:text-muted-foreground",
        isActive && "bg-[hsl(var(--selected-bg))] text-[hsl(var(--background))]",
        isCollapsed && "!size-8 !p-2 justify-center",
        className,
      )}
      {...props}
    >
      {children}
    </Comp>
  )
})
SidebarMenuButton.displayName = "SidebarMenuButton"

export {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarTrigger,
  NavItem,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
}
