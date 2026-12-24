import React, { useEffect, useState } from "react";
import { AlertTriangle, ChevronDown, Clock, RefreshCw, X } from "lucide-react";
import { CommonService } from "../service/commonservice.page";
import noImage from "../../public/assets/images/noImg.png";
import moment from "moment";

interface Group {
  id: string;
  unique_id: number;
  status: number;
  name: string;
}

interface Attendance {
  created_on: string;
  person_name: string;
  asset_no: string;
  image: string | null;
  title?: string;
  type?: string;
  is_active: number;
  model_name: string;
  department_name: string;
  designation_name: string;
  register_number: string;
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
  const [cameraList, setCameraList] = useState<Group[]>([]);
  const [selectedCamera, setSelectedCamera] = useState<Group | null>(null);
  const [cameraDropdownOpen, setCameraDropdownOpen] = useState(false);
  const [cameraSearch, setCameraSearch] = useState("");
  const [attendanceList, setAttendanceList] = useState<Attendance[]>([]);
  const [loadingCameras, setLoadingCameras] = useState(true);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [today] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());
  const [lightboxEntry, setLightboxEntry] = useState<Attendance | null>(null);

  useEffect(() => {
    const clockInterval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(clockInterval);
  }, []);

  useEffect(() => {
    loadCameraList();
  }, []);

  // Refresh the attendance list for the selected camera every 5 minutes
  useEffect(() => {
    if (!selectedCamera) return;

    const pageRefreshInterval = setInterval(
      () => {
        loadAttendance(selectedCamera.id);
      },
      5 * 60 * 1000,
    ); // 5 minutes

    return () => clearInterval(pageRefreshInterval);
  }, [selectedCamera]);

  useEffect(() => {
    if (selectedCamera) {
      loadAttendance(selectedCamera.id);

      // Poll every 15s to keep the list live
      const intervalId = setInterval(
        () => loadAttendance(selectedCamera.id),
        15000,
      );
      return () => clearInterval(intervalId);
    } else {
      setAttendanceList([]);
    }
  }, [selectedCamera]);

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

  const loadCameraList = async () => {
    try {
      const cameraData = await CommonService.GetAll("/GroupCameraList");
      setCameraList(cameraData.length > 0 ? cameraData : []);
    } catch (error) {
      console.error("Error loading camera list:", error);
    } finally {
      setLoadingCameras(false);
    }
  };

  const loadAttendance = async (cameraId: string) => {
    setLoadingAttendance(true);
    try {
      const attendanceData = await CommonService.GetAll(
        `/LiveGroupAttendanceList/${cameraId}`,
      );
      setAttendanceList(attendanceData.length > 0 ? attendanceData : []);
    } catch (error) {
      console.error("Error loading live attendance:", error);
    } finally {
      setLoadingAttendance(false);
    }
  };

  const formatDate = (date: Date) =>
    date.toLocaleDateString("en-US", {
      weekday: "long",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const formatClockTime = (date: Date) =>
    date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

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

  const filteredCameraList = cameraList.filter((camera) =>
    camera.name.toLowerCase().includes(cameraSearch.toLowerCase()),
  );

  return (
    <div className="p-6 dark:bg-black min-h-screen">
      <BlinkStyles />

      <div className="border-t-4 border-red-800 -mx-6 -mt-6 mb-6" />

      <h2 className="text-2xl font-bold text-gray-900 dark:text-white-light text-center mb-6">
        Live Attendance - {formatDate(today)} {formatClockTime(currentTime)}
      </h2>
      
      <div className="flex flex-col lg:relative lg:flex-row items-center justify-center gap-2 lg:gap-3 mb-5">
        {selectedCamera && (
          <h3 className="text-2xl font-bold text-gray-600 dark:text-white-light text-center">
            {selectedCamera.name}
          </h3>
        )}

        {selectedCamera && (
          <div className="flex items-center justify-center gap-3 lg:absolute lg:right-0">
            {attendanceList.length > 0 && attendanceList[0]?.created_on && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 dark:bg-gray-800 px-3 py-1 text-xs font-medium text-gray-600 dark:text-white-light">
                <Clock size={13} />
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
              </span>
            )}
            <button
              onClick={() => loadAttendance(selectedCamera.id)}
              disabled={loadingAttendance}
              className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 dark:border-gray-700 px-3 py-1 text-xs font-medium text-gray-600 dark:text-white-light hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-50"
            >
              <RefreshCw
                size={13}
                className={loadingAttendance ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        )}
      </div>

      {/* Camera Dropdown */}
      {!selectedCamera && (
        <div className="flex justify-center mb-8">
          <div className="relative w-72">
            <div
              onClick={() => setCameraDropdownOpen((prev) => !prev)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-600 dark:text-white-light dark:bg-black cursor-pointer flex items-center justify-between min-h-[42px]"
            >
              <span className={selectedCamera ? "" : "text-gray-400 text-sm"}>
                {selectedCamera
                  ? selectedCamera.name
                  : loadingCameras
                    ? "Loading cameras..."
                    : "Select Camera Group"}
              </span>
              <ChevronDown
                size={18}
                className={`shrink-0 transition-transform ${
                  cameraDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </div>

            {cameraDropdownOpen && (
              <div className="absolute z-10 mt-1 w-full max-h-72 overflow-hidden bg-white dark:bg-black border border-gray-300 rounded-lg shadow-lg flex flex-col">
                <div className="p-2 border-b border-gray-200 dark:border-gray-700">
                  <input
                    type="text"
                    autoFocus
                    value={cameraSearch}
                    onChange={(e) => setCameraSearch(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    placeholder="Search camera..."
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md dark:bg-black dark:text-white-light focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div className="overflow-y-auto max-h-56">
                  {filteredCameraList.length > 0 ? (
                    filteredCameraList.map((camera) => (
                      <div
                        key={camera.id}
                        onClick={() => {
                          setSelectedCamera(camera);
                          setCameraDropdownOpen(false);
                          setCameraSearch("");
                        }}
                        className={`px-3 py-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 text-sm text-gray-700 dark:text-white-light ${
                          selectedCamera?.id === camera.id
                            ? "bg-blue-50 dark:bg-gray-900"
                            : ""
                        }`}
                      >
                        {camera.name}
                      </div>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-sm text-gray-400">
                      No cameras found
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Attendance Cards */}
      {!selectedCamera ? (
        <div className="p-6 text-center text-gray-500 dark:text-white-light">
          Select a camera to view live attendance
        </div>
      ) : loadingAttendance && attendanceList.length === 0 ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : attendanceList.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-4 gap-6">
          {attendanceList.map((entry, index) => {
            const isInactive = entry.is_active === 0;
            const statusType = (entry.title || entry.type || "").toUpperCase();
            const isIn = statusType === "IN";
            return (
              <div
                key={`${entry.register_number}-${entry.created_on}-${index}`}
                className={`animal-card relative rounded-3xl p-6 text-center border-2 bg-white dark:bg-zinc-900 ${
                  isInactive
                    ? "border-red-500 animate-blink-red"
                    : "border-green-500"
                }`}
              >
                {isInactive && (
                  <span className="absolute -top-3 -right-3 flex h-8 w-8 items-center justify-center rounded-full bg-yellow-400 shadow-md">
                    <AlertTriangle size={18} className="text-black" />
                  </span>
                )}

                <h3 className="text-lg font-bold capitalize text-blue-700 dark:text-blue-400">
                  {entry.person_name}
                </h3>
                <p className="mt-0.5 text-lg font-semibold capitalize text-zinc-800 dark:text-zinc-200">
                  {entry.register_number}
                </p>

                <p className="mt-0.5 text-md font-medium capitalize text-purple-700 dark:text-purple-400">
                  {entry.department_name}
                </p>
                <p className="mt-0.5 text-md font-medium capitalize text-pink-700 dark:text-pink-400">
                  {entry.designation_name}
                </p>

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
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-3">
                  {entry.model_name}
                </p>

                <div className="flex items-center justify-center">
                  <p className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
                    {formatDateTime(entry.created_on)}
                  </p>
                </div>

                <div className="flex items-center justify-center mt-2">
                  <p
                    className={`text-xs font-bold px-3 py-1 rounded-full ${
                      isIn ? "bg-green-500 text-white" : "bg-red-500 text-white"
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
        <div className="p-6 text-center text-gray-500 dark:text-white-light">
          No attendance records available
        </div>
      )}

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
