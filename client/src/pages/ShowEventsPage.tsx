import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  PlusCircle,
  Eye,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  Calendar,
  Users,
  Ticket,
  LayoutGrid,
  List as ListIcon,
  RefreshCw,
  Filter,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import api from '../lib/api';
import { EventItem } from '../types';

const STATUS_STYLES: Record<string, string> = {
  published: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  draft: 'bg-amber-100 text-amber-700 border-amber-200',
  cancelled: 'bg-rose-100 text-rose-700 border-rose-200',
  completed: 'bg-brand-blue/10 text-brand-blue border-brand-blue/20',
};

const STATUS_ICON: Record<string, React.ReactNode> = {
  published: <CheckCircle className="w-3 h-3" />,
  draft: <Clock className="w-3 h-3" />,
  cancelled: <XCircle className="w-3 h-3" />,
  completed: <CheckCircle className="w-3 h-3" />,
};

export const ShowEventsPage: React.FC = () => {
  const navigate = useNavigate();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {
        page: page.toString(),
        limit: '12',
      };
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'all') params.status = statusFilter;

      const res = await api.get('/events', { params });
      if (res.data.success) {
        setEvents(res.data.data.events || []);
        setTotalPages(res.data.data.totalPages || 1);
        setTotalCount(res.data.data.totalCount || 0);
      } else {
        setError('Failed to load events.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // Debounce search
  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const handleDelete = async (eventId: string, eventTitle: string) => {
    if (!window.confirm(`Are you sure you want to delete "${eventTitle}"? This cannot be undone.`)) return;
    setDeletingId(eventId);
    try {
      await api.delete(`/events/${eventId}`);
      setEvents((prev) => prev.filter((e) => e._id !== eventId));
      setTotalCount((c) => c - 1);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete event.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleStatusChange = async (eventId: string, newStatus: string) => {
    try {
      const res = await api.patch(`/events/${eventId}/status`, { status: newStatus });
      if (res.data.success) {
        setEvents((prev) =>
          prev.map((e) => (e._id === eventId ? { ...e, status: newStatus as EventItem['status'] } : e))
        );
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update status.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 border-b border-brand-beige pb-6">
        <div>
          <span className="text-[10px] uppercase font-bold text-brand-blue tracking-wider block mb-1">
            Admin · Events Management
          </span>
          <h1 className="font-display font-black text-3xl text-brand-ink">All Events</h1>
          <p className="text-sm text-brand-ink-muted mt-1">
            {totalCount} event{totalCount !== 1 ? 's' : ''} in the platform
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchEvents}
            className="p-2.5 rounded-xl border border-brand-beige text-brand-ink hover:bg-brand-beige/50 transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <Link
            to="/events/create"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-brand-blue text-white font-bold text-sm hover:bg-brand-blue-hover shadow-cobalt transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            Create Event
          </Link>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-brand-ink-subtle absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, city, category..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-brand-beige bg-white text-brand-ink text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
          />
        </div>

        {/* Status filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-brand-ink-subtle" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-brand-beige bg-white text-xs font-semibold text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="cancelled">Cancelled</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {/* View toggle */}
        <div className="flex items-center rounded-xl border border-brand-beige overflow-hidden bg-white">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2.5 transition-colors ${viewMode === 'grid' ? 'bg-brand-blue text-white' : 'text-brand-ink-subtle hover:bg-brand-beige/50'}`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-2.5 transition-colors ${viewMode === 'list' ? 'bg-brand-blue text-white' : 'text-brand-ink-subtle hover:bg-brand-beige/50'}`}
          >
            <ListIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-3 mb-6">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading skeleton */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-48 rounded-2xl bg-brand-beige/40 animate-pulse" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-24 space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-brand-beige flex items-center justify-center mx-auto">
            <Calendar className="w-8 h-8 text-brand-ink-subtle" />
          </div>
          <h3 className="font-display font-bold text-xl text-brand-ink">No events found</h3>
          <p className="text-sm text-brand-ink-muted">
            {search || statusFilter !== 'all'
              ? 'Try adjusting your filters.'
              : 'Create the first event on the platform.'}
          </p>
          <Link
            to="/events/create"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-brand-blue text-white font-bold text-sm hover:bg-brand-blue-hover shadow-cobalt"
          >
            <PlusCircle className="w-4 h-4" />
            Create Event
          </Link>
        </div>
      ) : viewMode === 'list' ? (
        /* ── List view ── */
        <div className="space-y-3">
          {events.map((event) => (
            <div
              key={event._id}
              className="bg-white rounded-2xl border border-brand-beige p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:shadow-brand transition-shadow"
            >
              {/* Cover thumb */}
              <img
                src={event.coverImage}
                alt={event.title}
                className="w-full sm:w-20 h-16 sm:h-14 object-cover rounded-xl shrink-0"
              />

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="font-bold text-sm text-brand-ink truncate">{event.title}</h3>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase whitespace-nowrap ${
                      STATUS_STYLES[event.status] || 'bg-gray-100 text-gray-600 border-gray-200'
                    }`}
                  >
                    {STATUS_ICON[event.status]}
                    {event.status}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-brand-ink-muted">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(event.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {event.capacity} capacity
                  </span>
                  <span className="flex items-center gap-1 capitalize">
                    <Ticket className="w-3 h-3" />
                    {event.format}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 shrink-0">
                {/* Status quick-change */}
                <select
                  value={event.status}
                  onChange={(e) => handleStatusChange(event._id, e.target.value)}
                  className="text-xs font-semibold px-2 py-1.5 rounded-lg border border-brand-beige bg-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="completed">Completed</option>
                </select>

                <Link
                  to={`/events/${event.slug}`}
                  className="p-2 rounded-lg border border-brand-beige text-brand-ink-subtle hover:text-brand-blue hover:border-brand-blue transition-colors"
                  title="View"
                >
                  <Eye className="w-4 h-4" />
                </Link>

                <button
                  onClick={() => handleDelete(event._id, event.title)}
                  disabled={deletingId === event._id}
                  className="p-2 rounded-lg border border-brand-beige text-brand-ink-subtle hover:text-rose-600 hover:border-rose-200 transition-colors disabled:opacity-50"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* ── Grid view ── */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((event) => (
            <div
              key={event._id}
              className="bg-white rounded-2xl border border-brand-beige overflow-hidden hover:shadow-brand transition-shadow"
            >
              <div className="relative">
                <img
                  src={event.coverImage}
                  alt={event.title}
                  className="w-full h-40 object-cover"
                />
                <span
                  className={`absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${
                    STATUS_STYLES[event.status] || 'bg-gray-100 text-gray-600 border-gray-200'
                  }`}
                >
                  {STATUS_ICON[event.status]}
                  {event.status}
                </span>
              </div>

              <div className="p-4 space-y-3">
                <h3 className="font-bold text-sm text-brand-ink line-clamp-2">{event.title}</h3>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-brand-ink-muted">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(event.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {event.capacity}
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <select
                    value={event.status}
                    onChange={(e) => handleStatusChange(event._id, e.target.value)}
                    className="flex-1 text-xs font-semibold px-2 py-1.5 rounded-lg border border-brand-beige bg-white focus:outline-none"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="completed">Completed</option>
                  </select>

                  <Link
                    to={`/events/${event.slug}`}
                    className="p-2 rounded-lg border border-brand-beige text-brand-ink-subtle hover:text-brand-blue hover:border-brand-blue transition-colors"
                    title="View"
                  >
                    <Eye className="w-4 h-4" />
                  </Link>

                  <button
                    onClick={() => handleDelete(event._id, event.title)}
                    disabled={deletingId === event._id}
                    className="p-2 rounded-lg border border-brand-beige text-brand-ink-subtle hover:text-rose-600 hover:border-rose-200 transition-colors disabled:opacity-50"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-10">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="p-2.5 rounded-xl border border-brand-beige text-brand-ink hover:bg-brand-beige/50 disabled:opacity-40 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-brand-ink-muted">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="p-2.5 rounded-xl border border-brand-beige text-brand-ink hover:bg-brand-beige/50 disabled:opacity-40 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
