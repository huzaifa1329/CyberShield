
import { useEffect, useState } from "react";
import {
  Users,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  UserX,
} from "lucide-react";
import api from "../api/client";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function refreshUsers() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/admin/users", {
        params: {
          page: pagination.page,
          limit: pagination.limit,
          search: search || undefined,
          status: status || undefined,
        },
      });

      setUsers(response.data.data.users || []);
      setPagination(response.data.data.pagination);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load users."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;

    async function fetchUsers() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/admin/users", {
          params: {
            page: pagination.page,
            limit: pagination.limit,
            search: search || undefined,
            status: status || undefined,
          },
        });

        if (!ignore) {
          setUsers(response.data.data.users || []);
          setPagination(response.data.data.pagination);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message ||
              "Unable to load users."
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchUsers();

    return () => {
      ignore = true;
    };
  }, [
    pagination.page,
    pagination.limit,
    search,
    status,
  ]);

  function handleSearch(event) {
    event.preventDefault();

    setPagination((previous) => ({
      ...previous,
      page: 1,
    }));

    setSearch(searchInput.trim());
  }

  async function handleStatusChange(targetUser) {
    const nextStatus = !targetUser.isActive;
    const action = nextStatus ? "activate" : "disable";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${targetUser.fullName}?`
    );

    if (!confirmed) return;

    const reason = window.prompt(
      nextStatus
        ? "Enter the reason for reactivating this account:"
        : "Enter the evidence-based reason for disabling this account:"
    );

    if (reason === null) return;

    if (
      reason.trim().length < 10 ||
      reason.trim().length > 500
    ) {
      setError(
        "Reason must contain between 10 and 500 characters."
      );
      return;
    }

    setUpdatingId(targetUser._id);
    setError("");
    setNotice("");

    try {
      const response = await api.patch(
        `/admin/users/${targetUser._id}/status`,
        {
          isActive: nextStatus,
          reason: reason.trim(),
        }
      );

      setNotice(
        response.data.message || "User status updated successfully."
      );

      await refreshUsers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update user status."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-7">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[2px] text-[#f25c2a]">
            ADMINISTRATION
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            User Management
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Review registered user accounts and manage account access.
          </p>
        </div>

        <button
          onClick={refreshUsers}
          disabled={loading}
          className="secondary-button flex items-center gap-2"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* User Statistics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="panel p-5">
          <Users className="text-blue-400" size={21} />

          <p className="mt-4 text-sm text-gray-400">
            Total users
          </p>

          <p className="mt-1 text-2xl font-bold">
            {pagination.total}
          </p>
        </div>

        <div className="panel p-5">
          <UserCheck className="text-green-400" size={21} />

          <p className="mt-4 text-sm text-gray-400">
            Active in current results
          </p>

          <p className="mt-1 text-2xl font-bold">
            {users.filter((item) => item.isActive).length}
          </p>
        </div>

        <div className="panel p-5">
          <UserX className="text-yellow-400" size={21} />

          <p className="mt-4 text-sm text-gray-400">
            Disabled in current results
          </p>

          <p className="mt-1 text-2xl font-bold">
            {users.filter((item) => !item.isActive).length}
          </p>
        </div>
      </div>

      {/* Search and Status Filter */}
      <section className="panel p-5">
        <form
          onSubmit={handleSearch}
          className="grid gap-3 md:grid-cols-[1fr_170px_auto]"
        >
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />

            <input
              className="field pl-10"
              placeholder="Search name or email..."
              value={searchInput}
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
            />
          </div>

          <select
            className="field"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);

              setPagination((previous) => ({
                ...previous,
                page: 1,
              }));
            }}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>

          <button type="submit" className="primary-button">
            Search
          </button>
        </form>
      </section>

      {/* Notifications */}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-400">
          {notice}
        </div>
      )}

      {/* Users Table */}
      <section className="panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#2a323e] p-5">
          <div>
            <h2 className="font-semibold">
              Registered Users
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {pagination.total} user(s) found
            </p>
          </div>

          <Users size={21} className="text-[#f25c2a]" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#171c24] text-xs text-gray-500">
              <tr>
                <th className="p-4">USER</th>
                <th className="p-4">ROLE</th>
                <th className="p-4">STATUS</th>
                <th className="p-4">JOINED</th>
                <th className="p-4">ACTION</th>
              </tr>
            </thead>

            <tbody>
              {!loading &&
                users.map((item) => (
                  <tr
                    key={item._id}
                    className="border-t border-[#2a323e]"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#343d49] font-bold">
                          {item.fullName
                            ?.charAt(0)
                            ?.toUpperCase() || "U"}
                        </div>

                        <div>
                          <p className="font-medium">
                            {item.fullName}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {item.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="p-4">
                      <span className="text-xs text-gray-300">
                        USER
                      </span>
                    </td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs ${
                          item.isActive
                            ? "bg-green-500/10 text-green-400"
                            : "bg-red-500/10 text-red-400"
                        }`}
                      >
                        {item.isActive ? "ACTIVE" : "DISABLED"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap p-4 text-gray-400">
                      {new Date(
                        item.createdAt
                      ).toLocaleDateString()}
                    </td>

                    <td className="p-4">
                      <button
                        onClick={() => handleStatusChange(item)}
                        disabled={updatingId === item._id}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
                          item.isActive
                            ? "border-red-500/30 text-red-400 hover:bg-red-500/10"
                            : "border-green-500/30 text-green-400 hover:bg-green-500/10"
                        }`}
                      >
                        {updatingId === item._id
                          ? "Updating..."
                          : item.isActive
                            ? "Disable"
                            : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}

              {!loading && users.length === 0 && (
                <tr>
                  <td
                    colSpan="5"
                    className="p-10 text-center text-gray-500"
                  >
                    No users found.
                  </td>
                </tr>
              )}

              {loading && (
                <tr>
                  <td
                    colSpan="5"
                    className="p-10 text-center text-gray-400"
                  >
                    Loading users...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2a323e] p-4">
          <p className="text-xs text-gray-500">
            Page {pagination.page} of{" "}
            {Math.max(1, pagination.totalPages)}
          </p>

          <div className="flex gap-2">
            <button
              className="secondary-button flex items-center gap-1"
              disabled={pagination.page <= 1 || loading}
              onClick={() =>
                setPagination((previous) => ({
                  ...previous,
                  page: previous.page - 1,
                }))
              }
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <button
              className="secondary-button flex items-center gap-1"
              disabled={
                loading ||
                pagination.page >= pagination.totalPages ||
                pagination.totalPages === 0
              }
              onClick={() =>
                setPagination((previous) => ({
                  ...previous,
                  page: previous.page + 1,
                }))
              }
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
