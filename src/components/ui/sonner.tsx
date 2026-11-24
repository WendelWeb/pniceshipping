import { Toaster as Sonner } from "sonner";
import { CircleCheck, CircleX, Info, TriangleAlert } from "lucide-react";
import { useMediaQuery } from "@/lib/hooks";

/** App-wide notifications, styled like the rest of the interface. */
export function Toaster() {
  const desktop = useMediaQuery("(min-width: 640px)");
  return (
    <Sonner
      position={desktop ? "bottom-right" : "top-center"}
      gap={10}
      offset={desktop ? 24 : 16}
      closeButton={desktop}
      icons={{
        success: <CircleCheck className="size-[18px] text-brand-600" />,
        error: <CircleX className="size-[18px] text-red-600" />,
        info: <Info className="size-[18px] text-harbor-600" />,
        warning: <TriangleAlert className="size-[18px] text-amber-600" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "!rounded-xl !bg-surface !text-ink !ring-1 !ring-line !border-0 !shadow-lg !px-4 !py-3.5 !gap-3 !font-sans",
          title: "!text-[14.5px] !font-semibold !tracking-[-0.01em]",
          description: "!text-[13.5px] !text-ink-3",
          actionButton: "!bg-brand-600 !text-white !rounded-lg !font-semibold",
          cancelButton: "!bg-sunken !text-ink-2 !rounded-lg",
          closeButton: "!bg-surface !text-ink-3 !border-line hover:!text-ink",
        },
      }}
    />
  );
}
