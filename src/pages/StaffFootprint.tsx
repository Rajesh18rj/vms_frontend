import React, { useEffect, useRef, useState, useMemo } from "react";
import { Calendar } from "react-date-range";
import { format } from "date-fns";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";
import Select from "react-select";
import {
  Eraser,
  Search,
  Clock,
  Route,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import moment from "moment";
import { CommonHelper } from "../helper/helper";
import { CommonService } from "../service/commonservice.page";
import { useSelector } from "react-redux";
import { IRootState } from "../store";
import noImage from "../../public/assets/images/noImg.png";

// Helper to validate geographic coordinates
const isValidCoord = (lat: any, lng: any): boolean => {
  if (lat === null || lat === undefined || lng === null || lng === undefined) {
    return false;
  }
  const strLat = String(lat).trim();
  const strLng = String(lng).trim();
  if (strLat === "" || strLng === "") return false;

  const numLat = typeof lat === "number" ? lat : parseFloat(strLat);
  const numLng = typeof lng === "number" ? lng : parseFloat(strLng);
  return (
    !isNaN(numLat) &&
    !isNaN(numLng) &&
    isFinite(numLat) &&
    isFinite(numLng) &&
    numLat >= -90 &&
    numLat <= 90 &&
    numLng >= -180 &&
    numLng <= 180
  );
};

// Calculate bearing in degrees from point A to point B for direction arrows
function getBearing(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const radLat1 = (lat1 * Math.PI) / 180;
  const radLat2 = (lat2 * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(radLat2);
  const x =
    Math.cos(radLat1) * Math.sin(radLat2) -
    Math.sin(radLat1) * Math.cos(radLat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export interface ProcessedWaypoint {
  num: number;
  originalIndex: number;
  label: string;
  rawTime: any;
  displayTime: string;
  rawLat: string;
  rawLng: string;
  lat: number;
  lng: number;
  isSimulated: boolean;
}

const StaffFootprint = () => {
  const themeConfig = useSelector((state: IRootState) => state.themeConfig);
  const dark_theme = themeConfig.isDarkMode;

  const [students, setStudents] = useState<any[]>([]);
  const [footprintData, setFootprintData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [activeStop, setActiveStop] = useState<number | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [mapLibLoaded, setMapLibLoaded] = useState(false);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const routesLayerRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const markersMapRef = useRef<{ [key: number]: any }>({});

  // Process raw footprint data into normalized waypoints with coordinates and formatted time
  const processedWaypoints: ProcessedWaypoint[] = useMemo(() => {
    if (!Array.isArray(footprintData) || footprintData.length === 0) return [];

    const baseLat = 10.81465;
    const baseLng = 78.67285;
    // Sequential campus positions for testing when coordinates in DB are non-numeric ("sdf")
    const simulatedOffsets = [
      { dLat: 0.0, dLng: 0.0 },
      { dLat: 0.00075, dLng: 0.00115 },
      { dLat: 0.00165, dLng: 0.00065 },
      { dLat: 0.00115, dLng: -0.00085 },
      { dLat: 0.00035, dLng: -0.00125 },
      { dLat: -0.00055, dLng: -0.00055 },
    ];

    return footprintData.map((item, index) => {
      const rawLat =
        item?.lat !== null && item?.lat !== undefined ? String(item.lat) : "N/A";
      const rawLng =
        item?.lng !== null && item?.lng !== undefined ? String(item.lng) : "N/A";
      const isReal = isValidCoord(item?.lat, item?.lng);

      let lat: number;
      let lng: number;
      let isSimulated = false;

      if (isReal) {
        lat = typeof item.lat === "number" ? item.lat : parseFloat(item.lat);
        lng = typeof item.lng === "number" ? item.lng : parseFloat(item.lng);
        // If consecutive detections are at the exact same coordinates, apply slight micro-offset for line visibility
        if (index > 0) {
          const prev = footprintData.slice(0, index);
          const sameCoordsCount = prev.filter(
            (p) =>
              isValidCoord(p.lat, p.lng) &&
              Math.abs(parseFloat(p.lat) - lat) < 0.00001 &&
              Math.abs(parseFloat(p.lng) - lng) < 0.00001
          ).length;
          if (sameCoordsCount > 0) {
            const angle = sameCoordsCount * 1.05;
            lat += 0.00018 * Math.cos(angle);
            lng += 0.00018 * Math.sin(angle);
          }
        }
      } else {
        isSimulated = true;
        const offset =
          simulatedOffsets[index % simulatedOffsets.length] || {
            dLat: index * 0.00045,
            dLng: index * 0.00045,
          };
        lat = baseLat + offset.dLat;
        lng = baseLng + offset.dLng;
      }

      let displayTime = "Not recorded";
      if (item?.time) {
        if (moment(item.time).isValid()) {
          displayTime = moment(item.time).format("hh:mm:ss A");
        } else {
          displayTime = String(item.time);
        }
      }

      return {
        num: index + 1,
        originalIndex: index,
        label: item?.label || `Camera ${index + 1}`,
        rawTime: item?.time,
        displayTime,
        rawLat,
        rawLng,
        lat,
        lng,
        isSimulated,
      };
    });
  }, [footprintData]);

  const hasSimulatedCoords = useMemo(() => {
    return processedWaypoints.some((wp) => wp.isSimulated);
  }, [processedWaypoints]);

  // Load Leaflet library dynamically once
  useEffect(() => {
    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    const onLeafletReady = () => setMapLibLoaded(true);

    if ((window as any).L) {
      onLeafletReady();
    } else {
      let script = document.getElementById("leaflet-js") as HTMLScriptElement;
      if (!script) {
        script = document.createElement("script");
        script.id = "leaflet-js";
        script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
        document.head.appendChild(script);
      }
      script.addEventListener("load", onLeafletReady);
    }

    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  // Initialize Leaflet map instance once
  useEffect(() => {
    if (!mapLibLoaded || !mapRef.current) return;
    const L = (window as any).L;
    if (!L) return;

    if (!leafletMapRef.current) {
      const map = L.map(mapRef.current, {
        center: [10.81465, 78.67285],
        zoom: 16,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      routesLayerRef.current = L.featureGroup().addTo(map);
      markersLayerRef.current = L.featureGroup().addTo(map);
      leafletMapRef.current = map;
    }
  }, [mapLibLoaded]);

  // Render Line Diagram and Markers on the map whenever processedWaypoints or activeStop changes
  useEffect(() => {
    if (!leafletMapRef.current || !routesLayerRef.current || !markersLayerRef.current)
      return;
    const L = (window as any).L;
    if (!L) return;

    const map = leafletMapRef.current;
    const routesGroup = routesLayerRef.current;
    const markersGroup = markersLayerRef.current;

    routesGroup.clearLayers();
    markersGroup.clearLayers();
    markersMapRef.current = {};

    if (processedWaypoints.length === 0) return;

    // 1. Draw Connecting Line Diagram (Polyline with directional arrows)
    if (processedWaypoints.length > 1) {
      const latLngs = processedWaypoints.map((wp) => [wp.lat, wp.lng]);

      // Outer glowing line
      L.polyline(latLngs, {
        color: "#3b82f6",
        weight: 8,
        opacity: 0.3,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(routesGroup);

      // Core line diagram path
      L.polyline(latLngs, {
        color: "#2563eb",
        weight: 3.5,
        opacity: 0.95,
        dashArray: "6, 6",
        lineCap: "round",
      }).addTo(routesGroup);

      // Directional arrow markers along each line segment
      for (let i = 0; i < processedWaypoints.length - 1; i++) {
        const p1 = processedWaypoints[i];
        const p2 = processedWaypoints[i + 1];
        const midLat = (p1.lat + p2.lat) / 2;
        const midLng = (p1.lng + p2.lng) / 2;
        const bearing = getBearing(p1.lat, p1.lng, p2.lat, p2.lng);

        const arrowIcon = L.divIcon({
          className: "line-arrow-marker",
          html: `
            <div style="transform: rotate(${bearing}deg); width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; pointer-events: none; filter: drop-shadow(0 1px 2px rgba(0,0,0,0.35));">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#2563eb" stroke="#ffffff" stroke-width="2" stroke-linejoin="round">
                <polygon points="12,2 22,22 12,17 2,22"></polygon>
              </svg>
            </div>
          `,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        });

        L.marker([midLat, midLng], {
          icon: arrowIcon,
          interactive: false,
        }).addTo(routesGroup);
      }
    }

    // 2. Add Waypoint Pin Markers
    processedWaypoints.forEach((wp, i) => {
      const isFirst = i === 0;
      const isLast = i === processedWaypoints.length - 1;
      const isSelected = activeStop === i;

      const bg = isFirst ? "#10b981" : isLast ? "#ef4444" : "#2563eb";
      const size = isSelected ? 34 : 28;

      const pinIcon = L.divIcon({
        className: "custom-map-pin",
        html: `
          <div style="
            position: relative;
            display: flex;
            flex-direction: column;
            align-items: center;
            cursor: pointer;
            transform: translate(-50%, -100%);
          ">
            <div style="
              min-width: ${size}px;
              height: ${size}px;
              padding: 0 6px;
              background: ${bg};
              color: white;
              border: 2px solid #ffffff;
              border-radius: 9999px;
              box-shadow: 0 4px 12px ${bg}80, 0 2px 4px rgba(0,0,0,0.25);
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 11px;
              font-weight: 800;
              letter-spacing: -0.02em;
              transition: all 0.2s ease;
              transform: ${isSelected ? "scale(1.18)" : "scale(1)"};
            ">
              #${wp.num}
            </div>
            <div style="
              width: 0;
              height: 0;
              border-left: 5px solid transparent;
              border-right: 5px solid transparent;
              border-top: 6px solid ${bg};
              margin-top: -1px;
            "></div>
          </div>
        `,
        iconSize: [size, size + 6],
        iconAnchor: [size / 2, size + 6],
      });

      const marker = L.marker([wp.lat, wp.lng], {
        icon: pinIcon,
      }).addTo(markersGroup);

      marker.on("click", () => {
        handleSelectStop(i);
      });

      const popupHtml = `
        <div style="font-family: inherit; min-width: 220px; padding: 4px;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px solid #e2e8f0;">
            <span style="padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 700; color: white; background: ${bg};">
              Stop #${wp.num} ${isFirst ? "(Start)" : isLast ? "(End)" : ""}
            </span>
            <span style="font-size: 13px; font-weight: 700; color: #1e293b;">${wp.label}</span>
          </div>
          <div style="display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: #334155;">
            <div style="display: flex; justify-content: space-between;">
              <span style="color: #64748b;">🕒 Time:</span>
              <span style="font-weight: 600; color: #0f172a;">${wp.displayTime}</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="color: #64748b;">📍 Latitude:</span>
              <span style="font-family: monospace; font-weight: 600; color: #0f172a;">${wp.rawLat}</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="color: #64748b;">📍 Longitude:</span>
              <span style="font-family: monospace; font-weight: 600; color: #0f172a;">${wp.rawLng}</span>
            </div>
            ${wp.isSimulated
          ? `
              <div style="margin-top: 4px; padding: 5px 8px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; font-size: 11px; color: #92400e; line-height: 1.3;">
                ⚠️ Raw DB coordinates: <code>${wp.rawLat}</code>. Displayed on campus layout.
              </div>
            `
          : ""
        }
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      markersMapRef.current[i] = marker;
    });

    // 3. Zoom / fit bounds to include all waypoints
    if (processedWaypoints.length > 1) {
      const bounds = processedWaypoints.map((wp) => [wp.lat, wp.lng]);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 17 });
    } else if (processedWaypoints.length === 1) {
      map.setView([processedWaypoints[0].lat, processedWaypoints[0].lng], 16);
    }

    setTimeout(() => {
      map.invalidateSize();
    }, 150);
  }, [processedWaypoints, activeStop]);

  // Load initial person list and set click outside listener
  useEffect(() => {
    loadData();

    function handleClickOutside(event: any) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const stuData = await CommonService.GetAll("/PersonList");
      if (Array.isArray(stuData) && stuData.length > 0) {
        setStudents(stuData);
        // Pre-select Rani if present for immediate testing
        const rani = stuData.find(
          (s: any) =>
            s.name === "Rani" || s.id === "a2ee2742-dddb-444c-ac06-e2f607bf8e47"
        );
        if (rani) {
          const opt = {
            value: rani.id,
            label: `${rani.register_number} - ${rani.name} - ${rani?.department?.name || "Dep"}`,
            student: rani,
          };
          setSelectedStudent(opt);
          // Auto-fetch footprint data for Rani on current date
          const dateStr = moment().format("YYYY-MM-DD");
          fetchFootprint(rani.id, dateStr);
        }
      } else {
        setStudents([]);
      }
    } catch (error) {
      console.error("Error loading person list:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFootprint = async (personId: string, dateStr: string) => {
    try {
      setLoading(true);
      const data = await CommonService.GetAll(`/Footprint/${personId}/${dateStr}`);
      if (Array.isArray(data)) {
        setFootprintData(data);
        setActiveStop(data.length > 0 ? 0 : null);
        if (data.length === 0) {
          CommonHelper.ErrorToaster("No footprint data found for this date");
        }
      } else {
        setFootprintData([]);
        CommonHelper.ErrorToaster("Invalid response format from footprint API");
      }
    } catch (error) {
      console.error("Error loading footprint data:", error);
      CommonHelper.ErrorToaster("Failed to load footprint data");
      setFootprintData([]);
    } finally {
      setLoading(false);
    }
  };

  const options = students.map((student) => ({
    value: student.id,
    label: `${student.register_number} - ${student.name} - ${student?.department?.name || "Dep"}`,
    student: student,
  }));

  const handleChange = (selectedOption: any) => {
    setSelectedStudent(selectedOption);
    setFootprintData([]);
    setActiveStop(null);
    if (selectedOption && selectedDate) {
      const personId = selectedOption?.student?.id || selectedOption?.value;
      const dateStr = moment(selectedDate).format("YYYY-MM-DD");
      fetchFootprint(personId, dateStr);
    }
  };

  const clearFilter = () => {
    setSelectedStudent(null);
    setSelectedDate(new Date());
    setFootprintData([]);
    setActiveStop(null);
    if (routesLayerRef.current) routesLayerRef.current.clearLayers();
    if (markersLayerRef.current) markersLayerRef.current.clearLayers();
  };

  const handleSearch = () => {
    if (!selectedDate) {
      CommonHelper.ErrorToaster("Please select a date");
      return;
    }
    if (!selectedStudent) {
      CommonHelper.ErrorToaster("Please select an Employee");
      return;
    }
    const dateStr = moment(selectedDate).format("YYYY-MM-DD");
    const personId = selectedStudent?.student?.id || selectedStudent?.value;
    fetchFootprint(personId, dateStr);
  };

  const handleSelectStop = (index: number) => {
    setActiveStop(index);
    const wp = processedWaypoints[index];
    if (wp && leafletMapRef.current) {
      leafletMapRef.current.setView([wp.lat, wp.lng], 17, { animate: true });
      const marker = markersMapRef.current[index];
      if (marker) {
        marker.openPopup();
      }
    }
  };

  const studentDetails = selectedStudent?.student;

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white-light flex items-center gap-2">
            <Route className="text-blue-600 dark:text-blue-400" size={26} />
            Employee Footprint
          </h2>
          <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
            Visual movement line diagram with camera detection points, timestamps, and GPS coordinates
          </p>
        </div>

        {/* Quick Test Button */}
        <div className="flex items-center gap-2">
          {/* <button
            onClick={() => {
              const rani = students.find(
                (s: any) =>
                  s.id === "a2e8a619-c6da-4b7a-9df3-26934ef93ee4" ||
                  s.name === "Rani"
              );
              if (rani) {
                setSelectedStudent({
                  value: rani.id,
                  label: `${rani.register_number} - ${rani.name} - ${rani?.department?.name || "Dep"}`,
                  student: rani,
                });
                setSelectedDate(new Date(2026, 9, 6));
                fetchFootprint(rani.id, "2026-10-06");
              }
            }}
            className="text-xs font-semibold px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 dark:hover:bg-blue-900/60 rounded-lg border border-blue-200 dark:border-blue-800 transition-colors flex items-center gap-1.5"
          >
            <Sparkles size={14} />
            Test API: Rani (2026-10-06)
          </button> */}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mb-6 bg-white dark:bg-[#1b2e4b] border border-gray-200 dark:border-gray-700 rounded-xl p-4 shadow-sm relative z-30">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5">
            {/* Date Picker */}
            <div className="flex items-center gap-3">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                Date:
              </label>
              <div className="relative z-50" ref={wrapperRef}>
                <button
                  type="button"
                  onClick={() => setIsOpen(!isOpen)}
                  className="w-48 px-3.5 py-2 text-left bg-white dark:bg-[#121e32] border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center justify-between text-sm dark:text-white"
                >
                  <span className="font-medium text-gray-800 dark:text-gray-200">
                    {format(selectedDate, "MMM dd, yyyy")}
                  </span>
                  <svg
                    className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""
                      }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {isOpen && (
                  <div className="absolute top-full left-0 mt-2 z-[9999] shadow-2xl rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-white">
                    <Calendar
                      date={selectedDate}
                      onChange={(date) => {
                        setSelectedDate(date);
                        setIsOpen(false);
                        if (selectedStudent) {
                          const personId = selectedStudent?.student?.id || selectedStudent?.value;
                          const dateStr = moment(date).format("YYYY-MM-DD");
                          fetchFootprint(personId, dateStr);
                        }
                      }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Employee Selector */}
            <div className="flex items-center gap-3">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                Employee:
              </label>
              <div className="w-80 md:w-96">
                <Select
                  value={selectedStudent}
                  onChange={handleChange}
                  options={options}
                  placeholder="Select Employee..."
                  isClearable
                  isSearchable
                  className="react-select-container text-sm"
                  classNamePrefix="react-select"
                  styles={{
                    control: (base) => ({
                      ...base,
                      minHeight: "40px",
                      borderColor: "#d1d5db",
                      backgroundColor: dark_theme ? "#121e32" : "#ffffff",
                      color: dark_theme ? "#ffffff" : "#000000",
                    }),
                    singleValue: (base) => ({
                      ...base,
                      color: dark_theme ? "#ffffff" : "#1e293b",
                    }),
                    menu: (base) => ({
                      ...base,
                      zIndex: 9999,
                      backgroundColor: dark_theme ? "#121e32" : "#ffffff",
                    }),
                    option: (base, state) => ({
                      ...base,
                      backgroundColor: state.isSelected
                        ? "#2563eb"
                        : state.isFocused
                          ? dark_theme
                            ? "#1e293b"
                            : "#f1f5f9"
                          : "transparent",
                      color: state.isSelected
                        ? "#ffffff"
                        : dark_theme
                          ? "#ffffff"
                          : "#1e293b",
                    }),
                  }}
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleSearch}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 shadow-sm"
            >
              <Search size={16} />
              Search
            </button>
            <button
              onClick={clearFilter}
              className="bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5"
            >
              <Eraser size={16} />
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Demonstration Banner for "sdf" coordinates */}
      {/* {hasSimulatedCoords && (
        <div className="mb-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl p-3.5 flex items-start gap-3 shadow-sm">
          <AlertTriangle className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" size={20} />
          <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
            <span className="font-bold">Notice:</span> The database camera coordinates for these detections are non-numeric text (<code>"sdf"</code>).
            The map is displaying calibrated campus layout positions so the line diagram path can be visualized. 
            All original coordinate strings (<code>"sdf"</code>) and timestamps are preserved in the markers and timeline.
          </div>
        </div>
      )} */}

      {/* Main Content Area: Sidebar + Map */}
      <div className="flex flex-col lg:flex-row h-[78vh] bg-white dark:bg-[#1b2e4b] border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden shadow-sm relative z-10">
        {/* Sidebar */}
        <div className="w-full lg:w-80 min-w-[320px] bg-gray-50 dark:bg-[#121e32] border-r border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden">
          {/* Student Info Header */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-[#1b2e4b]">
            {studentDetails ? (
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="relative shrink-0"
                    onMouseEnter={() => setShowPreview(true)}
                    onMouseLeave={() => setShowPreview(false)}
                  >
                    <img
                      src={studentDetails.image || noImage}
                      alt={studentDetails.name}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        if (target.src !== noImage) {
                          target.src = noImage;
                        }
                      }}
                      className="w-14 h-14 rounded-xl object-cover border-2 border-gray-200 dark:border-gray-700 shadow-sm cursor-pointer"
                    />
                    {showPreview && (
                      <div className="fixed inset-0 z-[9999] pointer-events-none flex items-center justify-center bg-black/20">
                        <div className="bg-white p-2 rounded-xl shadow-2xl border">
                          <img
                            src={studentDetails.image || noImage}
                            alt={studentDetails.name}
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              if (target.src !== noImage) {
                                target.src = noImage;
                              }
                            }}
                            className="w-72 h-72 object-cover rounded-lg"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="overflow-hidden">
                    <div className="text-base font-bold text-gray-900 dark:text-white truncate">
                      {studentDetails.name}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Reg: <span className="font-semibold text-gray-700 dark:text-gray-300">{studentDetails.register_number}</span>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Dept: <span className="font-semibold text-gray-700 dark:text-gray-300">{studentDetails.department?.name || "N/A"}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-gray-50 dark:bg-[#121e32] p-2.5 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div>
                    <div className="text-[10px] text-gray-400 uppercase font-bold">Designation</div>
                    <div className="font-semibold text-gray-800 dark:text-gray-200 truncate">
                      {studentDetails.designation?.name || "N/A"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-gray-400 uppercase font-bold">Date</div>
                    <div className="font-semibold text-gray-800 dark:text-gray-200">
                      {format(selectedDate, "MMM dd, yyyy")}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-sm text-gray-500">
                Select an Employee to view footprint
              </div>
            )}
          </div>

          {/* Stops List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            <div className="px-2 py-1 text-[11px] font-bold text-gray-400 uppercase tracking-wider flex items-center justify-between">
              <span>Timeline Stops</span>
              <span>{processedWaypoints.length} Total</span>
            </div>

            {processedWaypoints.length > 0 ? (
              processedWaypoints.map((wp, i) => {
                const isFirst = i === 0;
                const isLast = i === processedWaypoints.length - 1;
                const isActive = activeStop === i;
                const dotColor = isFirst
                  ? "bg-emerald-500"
                  : isLast
                    ? "bg-rose-500"
                    : "bg-blue-600";

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSelectStop(i)}
                    className={`w-full flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${isActive
                      ? "bg-blue-50/80 dark:bg-blue-950/40 border-blue-400 dark:border-blue-600 shadow-sm"
                      : "bg-white dark:bg-[#1b2e4b] border-gray-200 dark:border-gray-700/60 hover:border-gray-300"
                      }`}
                  >
                    {/* Timeline dot & vertical connector */}
                    <div className="flex flex-col items-center pt-1 shrink-0">
                      <div
                        className={`w-3 h-3 rounded-full ${dotColor} ring-4 ${isActive ? "ring-blue-200 dark:ring-blue-800" : "ring-transparent"
                          }`}
                      />
                      {i < processedWaypoints.length - 1 && (
                        <div className="w-0.5 h-10 bg-gray-200 dark:bg-gray-700 mt-1" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-gray-900 dark:text-white truncate">
                          {wp.label}
                        </span>
                        <span className="text-[10px] font-mono font-bold text-gray-400">
                          #{wp.num}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        <Clock size={11} className="text-gray-400" />
                        <span>{wp.displayTime}</span>
                      </div>

                      <div className="text-[10px] font-mono text-gray-500 dark:text-gray-400 mt-1 bg-gray-50 dark:bg-black/20 px-1.5 py-0.5 rounded">
                        Lat: {wp.rawLat} | Lng: {wp.rawLng}
                      </div>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="text-center py-12 text-sm text-gray-400">
                {loading ? "Loading footprint data..." : "No footprint points available"}
              </div>
            )}
          </div>
        </div>

        {/* Leaflet Map Container */}
        <div className="flex-1 relative bg-slate-100 dark:bg-slate-900">
          <div ref={mapRef} className="w-full h-full min-h-[400px]" />

          {/* Floating Map Overlay Legend */}
          <div className="absolute top-3 right-3 z-[400] bg-white/95 dark:bg-[#121e32]/95 backdrop-blur-sm p-3 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 text-xs space-y-2">
            <div className="font-bold text-gray-800 dark:text-gray-200 text-[11px] uppercase tracking-wider">
              Line Diagram Legend
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
              <span className="text-gray-700 dark:text-gray-300">#1 Start Position</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-600"></span>
              <span className="text-gray-700 dark:text-gray-300">Intermediate Transit</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500"></span>
              <span className="text-gray-700 dark:text-gray-300">Final / Last Stop</span>
            </div>
            <div className="flex items-center gap-2 pt-1 border-t border-gray-100 dark:border-gray-700">
              <div className="w-6 h-0.5 bg-blue-600 border-dashed"></div>
              <span className="text-gray-600 dark:text-gray-400">Directional Path</span>
            </div>
          </div>

          {/* Empty State Overlay */}
          {processedWaypoints.length === 0 && !loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-50/80 dark:bg-black/60 backdrop-blur-sm p-6 text-center z-[400]">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600 dark:text-blue-400 mb-3">
                <Route size={32} />
              </div>
              <h3 className="text-base font-bold text-gray-800 dark:text-white mb-1">
                No Footprint Data Selected
              </h3>
              <p className="text-xs text-gray-500 max-w-sm mb-4">
                Select an employee and date above Dropdown
              </p>
            </div>
          )}

          {/* Loading Indicator */}
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/70 dark:bg-black/70 backdrop-blur-sm z-[500]">
              <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Loading Footprint Line Diagram...
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Global Map Leaflet Styling */}
      <style>{`
        .line-arrow-marker {
          background: transparent !important;
          border: none !important;
        }
        .custom-map-pin {
          background: transparent !important;
          border: none !important;
        }
        .leaflet-popup-content-wrapper {
          border-radius: 12px !important;
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1) !important;
          padding: 4px !important;
        }
        .leaflet-popup-content {
          margin: 10px 12px !important;
        }
      `}</style>
    </div>
  );
};

export default StaffFootprint;
