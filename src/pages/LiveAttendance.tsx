import React, { useEffect, useState } from "react";
import { AlertTriangle, Clock, RefreshCw, X } from "lucide-react";
import { CommonService } from "../service/commonservice.page";
import noImage from "../../public/assets/images/noImg.png";
import moment from "moment";

interface LiveAttendance {
  created_on: string;
  person_name: string;
  register_number: string;
  department_name: string;
  designation_name: string;
  model_name: string;
  image: string | null;
  title?: "IN" | "OUT" | string;
  type?: "IN" | "OUT" | string;
  is_active: 0 | 1;
}

const BlinkStyles = () => (
  <style>{`
    @keyframes blinkRed {
      0%, 100% { border-color: #ef4444; box-shadow: 0 0 0 0 rgba(239,68,68,0.4); }
      50% { border-color: #b91c1c; box-shadow: 0 0 0 8px rgba(239,68,68,0); }
    }
    .animate-blink-red {
      animation: blinkRed 1.4s infinite;
    }

    .animal-card {
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .animal-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 20px 40px -12px rgb(0 0 0 / 0.15);
    }

    @keyframes lightboxFadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes lightboxZoomIn {
      from { opacity: 0; transform: scale(0.92); }
      to { opacity: 1; transform: scale(1); }
    }
    .lightbox-overlay {
      animation: lightboxFadeIn 0.2s ease-out;
    }
    .lightbox-content {
      animation: lightboxZoomIn 0.2s ease-out;
    }
  `}</style>
);

const LiveAttendance = () => {
  const [attendanceList, setAttendanceList] = useState<LiveAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [lightboxEntry, setLightboxEntry] = useState<LiveAttendance | null>(null);

const REFRESH_INTERVAL = 30000; // 30 seconds
  const loadAttendance = async () => {
    setLoading(true);
    setError(null);
    try {
      const attendanceData = await CommonService.GetAll("/LiveAttendanceList");
      setAttendanceList(attendanceData.length > 0 ? attendanceData : []);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Error loading live attendance:", err);
      setError("Failed to load live data. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    debugger
    loadAttendance();

    const attendanceInterval = setInterval(loadAttendance, REFRESH_INTERVAL);

    const clockInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => {
      clearInterval(attendanceInterval);
      clearInterval(clockInterval);
    };
  }, []);

  // Close lightbox on Escape key
  useEffect(() => {
    if (!lightboxEntry) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxEntry(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxEntry]);

  const formatCurrentDateTime = (date: Date) => {
    const datePart = date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "2-digit",
      year: "numeric",
    });

    const timePart = date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });

    return `${datePart} - ${timePart}`;
  };

  const formatDateTime = (datetimeStr: string) => {
    if (!datetimeStr) return "";

    const date = new Date(datetimeStr.replace(" ", "T"));

    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];

    const day = String(date.getDate()).padStart(2, "0");
    const month = months[date.getMonth()];
    const year = date.getFullYear();

    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");

    const suffix = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;

    return `${day}-${month}-${year} - ${hours}:${minutes} ${suffix}`;
  };

  const getImageUrl = (imagePath: string | null | undefined, createdOn?: string): string => {
    if (!imagePath || typeof imagePath !== "string" || imagePath.trim() === "") {
      return noImage;
    }
    const trimmed = imagePath.trim();
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      return trimmed;
    }
    if (trimmed.startsWith("/api/PersonImage")) {
      return `https://blheaven.camlytix.ai/admin${trimmed}`;
    }
    const cleanPath = trimmed.replace(/^\/+/, "");
    if (/^\d{4}-\d{2}-\d{2}\//.test(cleanPath)) {
      return `https://blheaven.camlytix.ai/admin/api/PersonImage/${cleanPath}`;
    }
    let datePart = "";
    if (createdOn) {
      const rawDate = createdOn.split(" ")[0];
      if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
        datePart = rawDate;
      }
    }
    if (!datePart) {
      datePart = moment().format("YYYY-MM-DD");
    }
    return `https://blheaven.camlytix.ai/admin/api/PersonImage/${datePart}/${cleanPath}`;
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 p-6">
      <BlinkStyles />

      <div className="max-w-8xl mx-auto">
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-10">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">
             blheaven Live Attendance - {formatCurrentDateTime(currentTime)}
            </h1>
          </div>

          <div className="flex items-center gap-4 mt-6 lg:mt-0">
            {attendanceList.length > 0 && attendanceList[0]?.created_on && (
              <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400 bg-white dark:bg-zinc-900 px-4 py-2 rounded-2xl border border-zinc-200 dark:border-zinc-800">
                <Clock size={18} />
                Last Detection: {(() => {
                  try {
                    const rawDate = attendanceList[0]?.created_on;
                    if (!rawDate) return "";
                    return new Date(String(rawDate).replace(" ", "T")).toLocaleString("en-GB", {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                    })?.toUpperCase() || "";
                  } catch (e) {
                    return "";
                  }
                })()}
              </div>
            )}

            <button
              onClick={loadAttendance}
              disabled={loading}
              className="flex items-center gap-2 px-5 py-3 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-2xl font-medium transition-all active:scale-95 disabled:opacity-70"
            >
              <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
              Refresh Now
            </button>
          </div>
        </div>

        {/* Content */}
        {error ? (
          <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-900 rounded-3xl p-12 text-center">
            <AlertTriangle size={64} className="mx-auto text-red-500 mb-6" />
            <h3 className="text-2xl font-semibold text-red-900 dark:text-red-100">Unable to Load Data</h3>
            <p className="text-red-600 dark:text-red-400 mt-3">{error}</p>
            <button
              onClick={loadAttendance}
              className="mt-8 px-8 py-3 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-semibold"
            >
              Retry
            </button>
          </div>
        ) : loading && attendanceList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32">
            <div className="w-16 h-16 border-4 border-zinc-300 dark:border-zinc-700 border-t-red-600 rounded-full animate-spin" />
            <p className="mt-8 text-zinc-600 dark:text-zinc-400 text-lg">Fetching live activity...</p>
          </div>
        ) : attendanceList.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-4 gap-6">
            {attendanceList.map((entry, index) => {
              const isActive = entry.is_active === 1;
              const statusType = (entry.title || entry.type || "").toUpperCase();
              const isIn = statusType === "IN";
              return (
                <div
                  key={`${entry.model_name}-${entry.created_on}-${index}`}
                  className={`animal-card relative rounded-3xl p-6 text-center border-2 bg-white dark:bg-zinc-900 ${
                    isActive
                      ? "border-green-500"
                      : "border-red-500 animate-blink-red"
                  }`}
                >
                  {/* Person name */}
                  <h3 className="text-lg font-bold capitalize text-blue-700 dark:text-blue-400">
                    {entry.person_name}
                  </h3>

                   {/* Register Number */}
                  <h3 className="text-lg font-semibold capitalize text-black dark:text-black">
                    {entry.register_number}
                  </h3>

                   {/* Department Name */}
                  <h3 className="text-md font-medium capitalize text-purple-700 dark:text-purple-400">
                    {entry.department_name}
                  </h3>

                   {/* Designation Name */}
                  <h3 className="text-md font-medium capitalize text-pink-700 dark:text-pink-400">
                    {entry.designation_name}
                  </h3>

                  {/* Image */}
                  <div className="flex justify-center my-5">
                    <div
                      className="w-68 h-60 rounded-2xl overflow-hidden flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 border-2 border-zinc-200 dark:border-zinc-700 shadow-md cursor-pointer"
                      onClick={() => setLightboxEntry(entry)}
                    >
                      <img
                        src={getImageUrl(entry.image, entry.created_on)}
                        alt={entry.person_name}
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          if (target.src !== noImage) {
                            target.src = noImage;
                          }
                        }}
                        className="w-full h-full object-fill"
                      />
                    </div>
                  </div>

                  {/* Model Name */}
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-3">
                    {entry.model_name}
                  </p>

                  {/* Footer: created_on (left) - title badge (right) */}
                  <div className="flex items-center justify-center">
                    <p className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
                      {formatDateTime(entry.created_on)}
                    </p>

                  </div>

                  <div className="flex items-center justify-center mt-2"> 
                     <p
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        isIn
                          ? "bg-green-500 text-white"
                          : "bg-red-500 text-white"
                      }`}
                    >
                      {statusType || (isIn ? "IN" : "OUT")}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-32">
            <div className="text-8xl mb-6 opacity-40">🌿</div>
            <h3 className="text-3xl font-semibold text-zinc-700 dark:text-zinc-300">No Activity Detected</h3>
            <p className="text-zinc-500 dark:text-zinc-400 mt-4 max-w-md mx-auto">
              The system is monitoring. New detections will appear here automatically.
            </p>
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightboxEntry && (
        <div
          className="lightbox-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6"
          onClick={() => setLightboxEntry(null)}
        >
          <div
            className="lightbox-content relative max-w-3xl w-full bg-white dark:bg-zinc-900 rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setLightboxEntry(null)}
              className="absolute top-4 right-4 z-10 flex items-center justify-center w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 text-white transition-colors"
              aria-label="Close"
            >
              <X size={22} />
            </button>

            <img
              src={getImageUrl(lightboxEntry.image, lightboxEntry.created_on)}
              alt={lightboxEntry.person_name}
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                if (target.src !== noImage) {
                  target.src = noImage;
                }
              }}
              className="w-full max-h-[75vh] object-contain bg-zinc-100 dark:bg-zinc-800"
            />

            <div className="p-6 text-center">
              <h3 className="text-xl font-bold capitalize text-blue-700 dark:text-blue-400">
                {lightboxEntry.person_name}
              </h3>
              <p className="text-md font-semibold text-zinc-700 dark:text-zinc-300 mt-1">
                {lightboxEntry.register_number}
              </p>
              <p className="text-sm text-purple-700 dark:text-purple-400 mt-1">
                {lightboxEntry.department_name} • {lightboxEntry.designation_name}
              </p>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2">
                {formatDateTime(lightboxEntry.created_on)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveAttendance;