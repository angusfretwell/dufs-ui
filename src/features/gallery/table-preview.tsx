import Papa from "papaparse";
import { useMemo } from "react";

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const MAX_ROWS = 1000;
const NUMBER = /^-?[\d,]*\.?\d+%?$/;

export function TablePreview({
  source,
  className,
}: {
  source: string;
  className?: string;
}) {
  const { header, rows, total, numeric } = useMemo(() => {
    const [header = [], ...body] = Papa.parse<string[]>(source.trim(), {
      skipEmptyLines: true,
    }).data;
    const numeric = header.map((_, column) =>
      body.every((row) => !row[column] || NUMBER.test(row[column].trim())),
    );
    return {
      header,
      rows: body.slice(0, MAX_ROWS),
      total: body.length,
      numeric,
    };
  }, [source]);

  return (
    <Table
      render={
        <div
          className={cn(
            "relative w-full overflow-auto overscroll-contain",
            className,
          )}
        />
      }
    >
      <TableHeader className="bg-background sticky top-0 z-1 shadow-[0_1px_var(--border)]">
        <TableRow>
          {header.map((cell, column) => (
            <TableHead
              key={column}
              className={cn(
                "first:ps-4 last:pe-4",
                numeric[column] && "text-right",
              )}
            >
              {cell}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, index) => (
          <TableRow key={index}>
            {header.map((_, column) => (
              <TableCell
                key={column}
                className={cn(
                  "first:ps-4 last:pe-4",
                  numeric[column] && "text-right tabular-nums",
                )}
              >
                {row[column]}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
      {total > MAX_ROWS && (
        <TableCaption className="mb-4">
          Showing the first {MAX_ROWS.toLocaleString()} of{" "}
          {total.toLocaleString()} rows
        </TableCaption>
      )}
    </Table>
  );
}
