"use client";

import { SearchOutlined } from "@ant-design/icons";
import { Empty, Input, Table } from "antd";
import type { TableProps } from "antd";
import { useMemo, useState } from "react";
import { matchSearch } from "@/lib/utils/format";

export interface DataTableProps<T> extends Omit<TableProps<T>, "dataSource"> {
  data: T[];
  /** Bật ô tìm kiếm; hàm trả về chuỗi để so khớp (không phân biệt dấu). */
  searchable?: (item: T) => string;
  searchPlaceholder?: string;
  /** Nút/bộ lọc hiển thị bên phải ô tìm kiếm */
  toolbar?: React.ReactNode;
  emptyText?: string;
}

/**
 * Bảng dùng chung: tìm kiếm không dấu, phân trang tiếng Việt, trạng thái rỗng
 * có nội dung rõ ràng.
 */
export function DataTable<T extends { id: string }>({
  data,
  searchable,
  searchPlaceholder = "Tìm kiếm…",
  toolbar,
  emptyText = "Chưa có dữ liệu",
  pagination,
  ...tableProps
}: DataTableProps<T>) {
  const [keyword, setKeyword] = useState("");

  const filtered = useMemo(() => {
    if (!searchable || !keyword.trim()) return data;
    return data.filter((item) => matchSearch(searchable(item), keyword));
  }, [data, searchable, keyword]);

  const mergedPagination =
    pagination === false
      ? (false as const)
      : {
          pageSize: 10,
          showSizeChanger: true,
          showTotal: (total: number, range: [number, number]) =>
            `${range[0]}–${range[1]} trên tổng ${total} mục`,
          ...(pagination ?? {}),
        };

  return (
    <div className="space-y-3">
      {(searchable || toolbar) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {searchable ? (
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder={searchPlaceholder}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="max-w-xs"
            />
          ) : (
            <span />
          )}
          {toolbar ? (
            <div className="flex flex-wrap items-center gap-2">{toolbar}</div>
          ) : null}
        </div>
      )}

      <Table<T>
        rowKey="id"
        dataSource={filtered}
        size="middle"
        scroll={{ x: "max-content" }}
        locale={{ emptyText: <Empty description={emptyText} /> }}
        pagination={mergedPagination}
        {...tableProps}
      />
    </div>
  );
}
