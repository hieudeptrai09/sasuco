import { Skeleton } from "antd";

export default function Loading() {
  return (
    <div className="space-y-4">
      <Skeleton active title paragraph={{ rows: 2 }} />
      <Skeleton active paragraph={{ rows: 6 }} />
    </div>
  );
}
