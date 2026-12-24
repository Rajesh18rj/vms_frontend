import React, { useEffect, useState } from "react";
import {
  NVR,
  Manufacturer,
  Location,
  Branch,
  Block,
  Floor,
} from "../types/types";
import {
  Camera as CameraIcon,
  Edit,
  MapPin,
  Plus,
  Radio,
  Save,
  Server,
  Settings,
  Trash2,
  XCircle,
} from "lucide-react";
import Swal from "sweetalert2";
import { CommonHelper } from "../helper/helper";
import { CommonService } from "../service/commonservice.page";

interface CameraItem {
  id: string;
  name: string;
  serial_number?: string | null;
  model_number?: string | null;
  manufacturer_id?: string | null;
  branch_id?: string | null;
  nvr_id: string;
  channel_no?: string | null;
  ip_address?: string | null;
  port?: number | null;
  camera_type?: string | null;
  location_id?: string | null;
  installed_date?: string | null;
  streaming_type?: string | null;
  streaming_url?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  display_order?: number | null;
  status?: boolean | number | null;
}

const Cameras = () => {
  const udata = CommonHelper.GetUserData();
  const user_id = udata?.id;

  const [cameras, setCameras] = useState<CameraItem[]>([]);
  const [nvrs, setNVRs] = useState<NVR[]>([]);
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);

  const [showModal, setShowModal] = useState(false);
  const [editingCamera, setEditingCamera] = useState<CameraItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    name: "",
    serial_number: "",
    model_number: "",
    branch_id: "",
    nvr_id: "",
    channel_no: "",
    port: "80",
    camera_type: "",
    location_id: "",
    installed_date: "",
    streaming_type: "",
    latitude: "",
    longitude: "",
    display_order: 0,
    status: true,
  });

  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  const selectedNVR = nvrs.find((nvr) => nvr.id === formData.nvr_id);

  // Filter NVRs based on selected branch.
  const filteredNVRs = nvrs.filter((nvr) => {
    if (!formData.branch_id) return false;
    const location = locations.find((item) => item.id === nvr.location_id);
    const floor = floors.find((item) => item.id === location?.floor_id);
    const block = blocks.find((item) => item.id === floor?.block_id);
    return block?.branch_id === formData.branch_id;
  });

  // Filter locations based on selected branch.
  const filteredLocations = locations.filter((location) => {
    const floor = floors.find((item) => item.id === location.floor_id);
    const block = blocks.find((item) => item.id === floor?.block_id);
    return block?.branch_id === formData.branch_id;
  });

  // Search and filter.
  const filterData = cameras.filter((camera) => {
    const search = searchText.toLowerCase();

    const nvr = nvrs.find((n) => n.id === camera.nvr_id);
    const manufacturer = manufacturers.find(
      (m) => m.id === camera.manufacturer_id
    );
    const location = locations.find((l) => l.id === camera.location_id);
    const floor = floors.find((f) => f.id === location?.floor_id);
    const block = blocks.find((b) => b.id === floor?.block_id);
    const branch = branches.find(
      (b) => b.id === (camera.branch_id || block?.branch_id)
    );

    return (
      camera.name?.toLowerCase().includes(search) ||
      camera.serial_number?.toLowerCase().includes(search) ||
      camera.model_number?.toLowerCase().includes(search) ||
      camera.ip_address?.toLowerCase().includes(search) ||
      (camera.channel_no !== null &&
        camera.channel_no !== undefined &&
        String(camera.channel_no).toLowerCase().includes(search)) ||
      camera.camera_type?.toLowerCase().includes(search) ||
      camera.streaming_type?.toLowerCase().includes(search) ||
      nvr?.asset_number?.toLowerCase().includes(search) ||
      nvr?.model_name?.toLowerCase().includes(search) ||
      manufacturer?.name?.toLowerCase().includes(search) ||
      location?.name?.toLowerCase().includes(search) ||
      floor?.name?.toLowerCase().includes(search) ||
      block?.name?.toLowerCase().includes(search) ||
      branch?.name?.toLowerCase().includes(search)
    );
  });

  const totalPages = Math.ceil(filterData.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filterData.slice(indexOfFirstItem, indexOfLastItem);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText, itemsPerPage]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);

      const [
        cameraData,
        nvrData,
        manufacturerData,
        locationData,
        branchData,
        blockData,
        floorData,
      ] = await Promise.all([
        CommonService.GetAll("/CameraList"),
        CommonService.GetAll("/NVRList"),
        CommonService.GetAll("/ManufacturerList"),
        CommonService.GetAll("/LocationList"),
        CommonService.GetAll("/BranchList"),
        CommonService.GetAll("/BlockList"),
        CommonService.GetAll("/FloorList"),
      ]);

      setCameras(Array.isArray(cameraData) ? cameraData : []);
      setNVRs(Array.isArray(nvrData) ? nvrData : []);
      setManufacturers(
        Array.isArray(manufacturerData) ? manufacturerData : []
      );
      setLocations(Array.isArray(locationData) ? locationData : []);
      setBranches(Array.isArray(branchData) ? branchData : []);
      setBlocks(Array.isArray(blockData) ? blockData : []);
      setFloors(Array.isArray(floorData) ? floorData : []);
    } catch (error) {
      console.error("Error loading Camera data:", error);
      CommonHelper.ErrorToaster("Unable to load data");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      serial_number: "",
      model_number: "",
      branch_id: "",
      nvr_id: "",
      channel_no: "",
      port: "80",
      camera_type: "",
      location_id: "",
      installed_date: "",
      streaming_type: "",
      latitude: "",
      longitude: "",
      display_order: 0,
      status: true,
    });

    setEditingCamera(null);
    setErrors({});
  };

  const handleFieldChange = (field: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [field]: "",
    }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Please enter a camera name";
    }

    if (!formData.branch_id) {
      newErrors.branch_id = "Please select a branch";
    }

  if (!formData.channel_no.trim()) {
    newErrors.channel_no = "Please enter a channel number";
  }

    if (!formData.nvr_id) {
      newErrors.nvr_id = "Please select an NVR";
    }

    if (formData.port.trim()) {
      const portNumber = Number(formData.port);
      if (
        !Number.isInteger(portNumber) ||
        portNumber < 1 ||
        portNumber > 65535
      ) {
        newErrors.port = "Port must be a whole number between 1 and 65535";
      }
    }

    if (formData.latitude.trim()) {
      const lat = Number(formData.latitude);
      if (Number.isNaN(lat) || lat < -90 || lat > 90) {
        newErrors.latitude = "Latitude must be between -90 and 90";
      }
    }

    if (formData.longitude.trim()) {
      const lng = Number(formData.longitude);
      if (Number.isNaN(lng) || lng < -180 || lng > 180) {
        newErrors.longitude = "Longitude must be between -180 and 180";
      }
    }

    if (
      formData.display_order !== 0 &&
      (!Number.isInteger(formData.display_order) ||
        formData.display_order < 1)
    ) {
      newErrors.display_order =
        "Display order must be a positive whole number";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleEdit = (camera: CameraItem) => {
    const cameraNVR = nvrs.find((nvr) => nvr.id === camera.nvr_id);
    const derivedLocationId = camera.location_id || cameraNVR?.location_id;
    const selectedLocation = locations.find(
      (location) => location.id === derivedLocationId
    );
    const selectedFloor = floors.find(
      (floor) => floor.id === selectedLocation?.floor_id
    );
    const selectedBlock = blocks.find(
      (block) => block.id === selectedFloor?.block_id
    );

    setEditingCamera(camera);

    setFormData({
      name: camera.name || "",
      serial_number: camera.serial_number || "",
      model_number: camera.model_number || "",
      branch_id: camera.branch_id || selectedBlock?.branch_id || "",
      nvr_id: camera.nvr_id || "",
      channel_no:
        camera.channel_no !== null && camera.channel_no !== undefined
          ? String(camera.channel_no)
          : "",
      port:
        camera.port !== null && camera.port !== undefined
          ? String(camera.port)
          : "",
      camera_type: camera.camera_type || "",
      location_id: camera.location_id || "",
      installed_date: camera.installed_date
        ? camera.installed_date.substring(0, 10)
        : "",
      streaming_type: camera.streaming_type || "",
      latitude:
        camera.latitude !== null && camera.latitude !== undefined
          ? String(camera.latitude)
          : "",
      longitude:
        camera.longitude !== null && camera.longitude !== undefined
          ? String(camera.longitude)
          : "",
      display_order: camera.display_order || 0,
      status:
        camera.status === null || camera.status === undefined
          ? true
          : Boolean(camera.status),
    });

    setErrors({});
    setShowModal(true);
  };

  const handleDelete = async (camera: CameraItem) => {
    Swal.fire({
      icon: "warning",
      title: "Are you sure?",
      text: `You want to delete ${camera.name || "this camera"}?`,
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#e7515a",
      padding: "2em",
      customClass: { popup: "sweet-alerts" },
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const res: any = await CommonService.CommonDelete(
            `/CameraDelete/${camera.id}`
          );

          if (res.Type === "S") {
            CommonHelper.SuccessToaster(res.Message);
            loadData();
          } else {
            if (
              res?.Message?.includes("Integrity constraint violation: 1451")
            ) {
              CommonHelper.ErrorToaster(
                "Camera cannot be deleted because it is referenced elsewhere"
              );
            } else {
              CommonHelper.ErrorToaster(
                res.Message || "Delete operation failed"
              );
            }
          }
        } catch (error) {
          console.error("Error deleting camera:", error);
          CommonHelper.ErrorToaster("An error occurred");
        }
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      setSaving(true);

      // IP address is populated by the backend from the selected NVR.
      const payload = {
        name: formData.name.trim(),
        serial_number: formData.serial_number.trim() || null,
        model_number: formData.model_number.trim() || null,
        branch_id: formData.branch_id || null,
        nvr_id: formData.nvr_id,
        channel_no: formData.channel_no.trim() || null,
        port: formData.port.trim() ? Number(formData.port) : null,
        camera_type: formData.camera_type.trim() || null,
        location_id: formData.location_id || null,
        installed_date: formData.installed_date || null,
        streaming_type: formData.streaming_type.trim() || null,
        latitude: formData.latitude.trim() ? Number(formData.latitude) : null,
        longitude: formData.longitude.trim()
          ? Number(formData.longitude)
          : null,
        display_order: formData.display_order || null,
        status: formData.status,
      };

      let result: any;

      if (editingCamera) {
        result = await CommonService.CommonPut(
          {
            id: editingCamera.id,
            ...payload,
            updated_by_id: user_id,
          },
          "/CameraUpdate"
        );
      } else {
        result = await CommonService.CommonPost(
          {
            ...payload,
            created_by_id: user_id,
          },
          "/CameraInsert"
        );
      }

      if (result.Type === "S") {
        CommonHelper.SuccessToaster(result.Message);
        setShowModal(false);
        resetForm();
        loadData();
      } else {
        CommonHelper.ErrorToaster(result.Message || "Operation failed");
      }
    } catch (error) {
      console.error("Error saving camera:", error);
      CommonHelper.ErrorToaster("An error occurred");
    } finally {
      setSaving(false);
    }
  };

  const getPageNumbers = () => {
    const pages: number[] = [];
    const maxPagesToShow = 5;

    if (totalPages <= maxPagesToShow) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else if (currentPage <= 3) {
      for (let i = 1; i <= 4; i++) {
        pages.push(i);
      }
      pages.push(-1, totalPages);
    } else if (currentPage >= totalPages - 2) {
      pages.push(1, -1);
      for (let i = totalPages - 3; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1, -1);
      for (let i = currentPage - 1; i <= currentPage + 1; i++) {
        pages.push(i);
      }
      pages.push(-1, totalPages);
    }

    return pages;
  };

  // Input styling.
  const inputClass =
    "form-input w-full rounded-lg border-gray-300 bg-white py-2.5 text-sm shadow-sm transition focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-gray-700 dark:bg-[#121212] dark:text-white";

  // Dropdown styling.
  const selectClass =
    "form-select w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-3 pr-10 text-sm font-medium text-gray-700 shadow-sm transition-all cursor-pointer hover:border-primary focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-gray-700 dark:bg-[#121212] dark:text-white";

  const getInputClass = (field: string) =>
    `${inputClass} ${
      errors[field]
        ? "!border-danger focus:!border-danger focus:!ring-danger/20"
        : ""
    }`;

  const getSelectClass = (field: string) =>
    `${selectClass} ${
      errors[field]
        ? "!border-danger focus:!border-danger focus:!ring-danger/20"
        : ""
    }`;

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-gray-800 dark:text-white">
              Camera Management
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Manage your camera devices.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="btn btn-primary flex items-center gap-2"
          >
            <Plus size={18} />
            Add Camera
          </button>
        </div>

        {/* Table */}
        <div className="panel">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h5 className="text-lg font-semibold dark:text-white">
              Camera List
            </h5>

            <input
              type="text"
              placeholder="Search..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="form-input w-full sm:w-64"
            />
          </div>

          <div className="table-responsive">
            <table className="table-hover">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Model</th>
                  <th>Manufacturer</th>
                  <th>NVR</th>
                  <th>Channel</th>
                  <th>IP Address</th>
                  <th>Location</th>
                  <th>Installed Date</th>
                  <th>Status</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>

              <tbody>
                {currentItems.length > 0 ? (
                  currentItems.map((camera) => {
                    const nvr = nvrs.find((n) => n.id === camera.nvr_id);
                    const manufacturer = manufacturers.find(
                      (m) => m.id === camera.manufacturer_id
                    );
                    const location = locations.find(
                      (l) => l.id === camera.location_id
                    );
                    const floor = floors.find(
                      (f) => f.id === location?.floor_id
                    );
                    const block = blocks.find(
                      (b) => b.id === floor?.block_id
                    );
                    const branch = branches.find(
                      (b) => b.id === (camera.branch_id || block?.branch_id)
                    );

                    return (
                      <tr key={camera.id}>
                        <td>
                          <div className="font-semibold text-gray-800 dark:text-white">
                            {camera.name || "-"}
                          </div>
                          {camera.camera_type && (
                            <div className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                              {camera.camera_type}
                            </div>
                          )}
                        </td>

                        <td>
                          <div>{camera.model_number || "-"}</div>
                          {camera.serial_number && (
                            <div className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                              S/N: {camera.serial_number}
                            </div>
                          )}
                        </td>

                        <td>{manufacturer?.name || "-"}</td>
                        <td>{nvr?.asset_number || nvr?.model_name || "-"}</td>
                        <td>{camera.channel_no || "-"}</td>
                        <td>{camera.ip_address || nvr?.ip_address || "-"}</td>

                        <td>
                          <div className="font-medium text-gray-800 dark:text-white">
                            {location?.name || "-"}
                          </div>
                          {(branch || block || floor) && (
                            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                              {[branch?.name, block?.name, floor?.name]
                                .filter(Boolean)
                                .join(" › ")}
                            </div>
                          )}
                        </td>

                        <td>
                          {camera.installed_date
                            ? camera.installed_date.substring(0, 10)
                            : "-"}
                        </td>

                        <td>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              camera.status
                                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                            }`}
                          >
                            {camera.status ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td>
                          <div className="flex items-center justify-center gap-4">
                            <button
                              type="button"
                              onClick={() => handleEdit(camera)}
                              title="Edit"
                              className="text-primary hover:text-primary/80"
                            >
                              <Edit size={18} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(camera)}
                              title="Delete"
                              className="text-danger hover:text-danger/80"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={10} className="py-6 text-center text-gray-500">
                      No Camera records found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {filterData.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <span>Show</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(Number(e.target.value))}
                  className="form-select w-20 py-1.5"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>
                <span>
                  Showing {indexOfFirstItem + 1} to{" "}
                  {Math.min(indexOfLastItem, filterData.length)} of{" "}
                  {filterData.length}
                </span>
              </div>

              <ul className="inline-flex items-center gap-1">
                <li>
                  <button
                    type="button"
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className="rounded border px-3 py-1.5 disabled:opacity-40 dark:border-gray-700"
                  >
                    {"<<"}
                  </button>
                </li>

                <li>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="rounded border px-3 py-1.5 disabled:opacity-40 dark:border-gray-700"
                  >
                    {"<"}
                  </button>
                </li>

                {getPageNumbers().map((page, index) => (
                  <li key={index}>
                    {page === -1 ? (
                      <span className="px-2">...</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        className={`rounded border px-3 py-1.5 dark:border-gray-700 ${
                          currentPage === page
                            ? "border-primary bg-primary text-white"
                            : "hover:bg-gray-100 dark:hover:bg-gray-800"
                        }`}
                      >
                        {page}
                      </button>
                    )}
                  </li>
                ))}

                <li>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage === totalPages}
                    className="rounded border px-3 py-1.5 disabled:opacity-40 dark:border-gray-700"
                  >
                    {">"}
                  </button>
                </li>

                <li>
                  <button
                    type="button"
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className="rounded border px-3 py-1.5 disabled:opacity-40 dark:border-gray-700"
                  >
                    {">>"}
                  </button>
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gray-500/60 p-4">
          <div className="flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-[#1b1b1b]">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-5 dark:border-gray-700 dark:bg-[#222]">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <CameraIcon size={21} />
                </div>

                <div>
                  <h5 className="text-lg font-bold text-gray-800 dark:text-white">
                    {editingCamera ? "Edit Camera" : "Add New Camera"}
                  </h5>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {editingCamera
                      ? "Update the camera information below."
                      : "Enter the camera information to register a new camera."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-200 hover:text-danger dark:hover:bg-gray-700"
                title="Close"
              >
                <XCircle size={21} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex min-h-0 flex-1 flex-col"
            >
              {/* Form Content */}
              <div className="overflow-y-auto px-6 py-5">
                {/* Camera Details */}
                <div className="mb-5 rounded-xl border border-gray-200 p-5 dark:border-gray-700">
                  <div className="mb-5 flex items-center gap-3 border-b border-gray-100 pb-3 dark:border-gray-700">
                    <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                      <CameraIcon size={18} />
                    </div>

                    <div>
                      <h6 className="text-sm font-semibold text-gray-800 dark:text-white">
                        Camera Details
                      </h6>
                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        Basic camera device information
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Camera Name <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) =>
                          handleFieldChange("name", e.target.value)
                        }
                        placeholder="Enter camera name"
                        className={getInputClass("name")}
                      />
                      {errors.name && (
                        <p className="mt-1.5 text-xs text-danger">
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Serial Number
                      </label>
                      <input
                        type="text"
                        value={formData.serial_number}
                        onChange={(e) =>
                          handleFieldChange("serial_number", e.target.value)
                        }
                        placeholder="Enter serial number"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Model Number
                      </label>
                      <input
                        type="text"
                        value={formData.model_number}
                        onChange={(e) =>
                          handleFieldChange("model_number", e.target.value)
                        }
                        placeholder="Enter model number"
                        className={inputClass}
                      />
                    </div>

                    <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Manufacturer (from NVR)
                    </label>
                    <input
                        type="text"
                        value={
                        manufacturers.find(
                            (m) => m.id === selectedNVR?.manufacturer_id
                        )?.name || ""
                        }
                        placeholder="Automatically fetched from selected NVR"
                        readOnly
                        className={`${inputClass} cursor-not-allowed bg-gray-100 dark:bg-gray-800`}
                    />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Camera Type
                      </label>
                      <input
                        type="text"
                        list="camera-type-options"
                        value={formData.camera_type}
                        onChange={(e) =>
                          handleFieldChange("camera_type", e.target.value)
                        }
                        placeholder="e.g. IN, OUT, Dome, Bullet"
                        className={inputClass}
                      />
                      <datalist id="camera-type-options">
                        <option value="IN" />
                        <option value="OUT" />
                        <option value="Dome" />
                        <option value="Bullet" />
                        <option value="PTZ" />
                      </datalist>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Status
                      </label>
                      <select
                        value={formData.status ? "true" : "false"}
                        onChange={(e) =>
                          handleFieldChange(
                            "status",
                            e.target.value === "true"
                          )
                        }
                        className={selectClass}
                      >
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Installation Location */}
                <div className="mb-5 rounded-xl border border-gray-200 p-5 dark:border-gray-700">
                  <div className="mb-5 flex items-center gap-3 border-b border-gray-100 pb-3 dark:border-gray-700">
                    <div className="rounded-lg bg-purple-50 p-2 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400">
                      <MapPin size={18} />
                    </div>

                    <div>
                      <h6 className="text-sm font-semibold text-gray-800 dark:text-white">
                        Installation Location
                      </h6>
                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        Select branch first to filter NVRs and locations
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Branch <span className="text-danger">*</span>
                      </label>
                      <select
                        value={formData.branch_id}
                        onChange={(e) => {
                          setFormData({
                            ...formData,
                            branch_id: e.target.value,
                            nvr_id: "",
                            location_id: "",
                          });

                          setErrors((prev) => ({
                            ...prev,
                            branch_id: "",
                            nvr_id: "",
                            location_id: "",
                          }));
                        }}
                        className={getSelectClass("branch_id")}
                      >
                        <option value="">Select Branch</option>
                        {branches.map((branch) => (
                          <option key={branch.id} value={branch.id}>
                            {branch.name}
                          </option>
                        ))}
                      </select>
                      {errors.branch_id && (
                        <p className="mt-1.5 text-xs text-danger">
                          {errors.branch_id}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Block / Floor / Location
                      </label>
                      <select
                        value={formData.location_id}
                        onChange={(e) =>
                          handleFieldChange("location_id", e.target.value)
                        }
                        disabled={!formData.branch_id}
                        className={`${selectClass} disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        <option value="">
                          {formData.branch_id
                            ? "Select installation location"
                            : "Select branch first"}
                        </option>

                        {filteredLocations.map((location) => {
                          const floor = floors.find(
                            (item) => item.id === location.floor_id
                          );
                          const block = blocks.find(
                            (item) => item.id === floor?.block_id
                          );

                          return (
                            <option key={location.id} value={location.id}>
                              {block?.name || "Block"} →{" "}
                              {floor?.name || "Floor"} → {location.name}
                            </option>
                          );
                        })}
                      </select>

                      {formData.branch_id &&
                        filteredLocations.length === 0 && (
                          <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                            No locations available for this branch.
                          </p>
                        )}
                    </div>
                  </div>
                </div>

                {/* NVR & Network Details */}
                <div className="mb-5 rounded-xl border border-gray-200 p-5 dark:border-gray-700">
                  <div className="mb-5 flex items-center gap-3 border-b border-gray-100 pb-3 dark:border-gray-700">
                    <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400">
                      <Server size={18} />
                    </div>

                    <div>
                      <h6 className="text-sm font-semibold text-gray-800 dark:text-white">
                        NVR & Network Details
                      </h6>
                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        IP address is automatically fetched from the selected NVR
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        NVR <span className="text-danger">*</span>
                      </label>
                      <select
                        value={formData.nvr_id}
                        onChange={(e) =>
                          handleFieldChange("nvr_id", e.target.value)
                        }
                        disabled={!formData.branch_id}
                        className={`${getSelectClass("nvr_id")} disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        <option value="">
                          {formData.branch_id
                            ? "Select NVR"
                            : "Select branch first"}
                        </option>
                        {filteredNVRs.map((nvr) => (
                          <option key={nvr.id} value={nvr.id}>
                            {nvr.asset_number || nvr.model_name || "NVR"}
                            {nvr.ip_address ? ` (${nvr.ip_address})` : ""}
                          </option>
                        ))}
                      </select>
                      {errors.nvr_id && (
                        <p className="mt-1.5 text-xs text-danger">
                          {errors.nvr_id}
                        </p>
                      )}
                      {formData.branch_id && filteredNVRs.length === 0 && (
                        <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                          No NVRs available for this branch.
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        IP Address (from NVR)
                      </label>
                      <input
                        type="text"
                        value={selectedNVR?.ip_address || ""}
                        placeholder="Auto-filled from selected NVR"
                        readOnly
                        disabled
                        className={`${inputClass} cursor-not-allowed bg-gray-100 opacity-75 dark:bg-gray-800`}
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Channel Number
                      </label>
                      <input
                        type="text"
                        value={formData.channel_no}
                        onChange={(e) =>
                          handleFieldChange("channel_no", e.target.value)
                        }
                        placeholder="e.g. 1"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Port
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={65535}
                        step={1}
                        value={formData.port}
                        onChange={(e) =>
                          handleFieldChange("port", e.target.value)
                        }
                        placeholder="Default: 80"
                        className={getInputClass("port")}
                      />
                      {errors.port && (
                        <p className="mt-1.5 text-xs text-danger">
                          {errors.port}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Streaming Details */}
                <div className="mb-5 rounded-xl border border-gray-200 p-5 dark:border-gray-700">
                  <div className="mb-5 flex items-center gap-3 border-b border-gray-100 pb-3 dark:border-gray-700">
                    <div className="rounded-lg bg-cyan-50 p-2 text-cyan-600 dark:bg-cyan-900/20 dark:text-cyan-400">
                      <Radio size={18} />
                    </div>

                    <div>
                      <h6 className="text-sm font-semibold text-gray-800 dark:text-white">
                        Streaming Details
                      </h6>
                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        Stream protocol and URL configuration
                      </p>
                    </div>
                  </div>


        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Streaming Type <span className="text-danger">*</span>
            </label>
            <select
            value={formData.streaming_type}
            onChange={(e) =>
                handleFieldChange("streaming_type", e.target.value)
            }
            className={getSelectClass("streaming_type")}
            >
            <option value="">Select Streaming Type</option>
            <option value="main">Main</option>
            <option value="sub">Sub</option>
            <option value="mobile">Mobile</option>
            </select>
            {errors.streaming_type && (
            <p className="mt-1.5 text-xs text-danger">
                {errors.streaming_type}
            </p>
            )}
        </div>

  <div>
    <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
      Streaming URL
    </label>
    <input
    type="text"
    value={
        editingCamera
        ? editingCamera.streaming_url || "Streaming URL not available"
        : "Automatically generated when saving"
    }
    readOnly
    className={`${inputClass} cursor-not-allowed bg-gray-100 dark:bg-gray-800`}
    />

    <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
    Streaming URL is automatically generated and cannot be edited.
    </p>
    <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
      URL is generated using the selected NVR and streaming type.
    </p>
  </div>
</div>



                </div>

                {/* Other Details */}
                <div className="rounded-xl border border-gray-200 p-5 dark:border-gray-700">
                  <div className="mb-5 flex items-center gap-3 border-b border-gray-100 pb-3 dark:border-gray-700">
                    <div className="rounded-lg bg-amber-50 p-2 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400">
                      <Settings size={18} />
                    </div>

                    <div>
                      <h6 className="text-sm font-semibold text-gray-800 dark:text-white">
                        Other Details
                      </h6>
                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        Installation date, display order, and coordinates
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Installed Date
                      </label>
                      <input
                        type="date"
                        value={formData.installed_date}
                        onChange={(e) =>
                          handleFieldChange("installed_date", e.target.value)
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Display Order
                      </label>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={formData.display_order || ""}
                        onChange={(e) =>
                          handleFieldChange(
                            "display_order",
                            e.target.value ? Number(e.target.value) : 0
                          )
                        }
                        placeholder="Enter display order"
                        className={getInputClass("display_order")}
                      />
                      {errors.display_order && (
                        <p className="mt-1.5 text-xs text-danger">
                          {errors.display_order}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Latitude
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={formData.latitude}
                        onChange={(e) =>
                          handleFieldChange("latitude", e.target.value)
                        }
                        placeholder="e.g. 11.0168"
                        className={getInputClass("latitude")}
                      />
                      {errors.latitude && (
                        <p className="mt-1.5 text-xs text-danger">
                          {errors.latitude}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Longitude
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={formData.longitude}
                        onChange={(e) =>
                          handleFieldChange("longitude", e.target.value)
                        }
                        placeholder="e.g. 76.9558"
                        className={getInputClass("longitude")}
                      />
                      {errors.longitude && (
                        <p className="mt-1.5 text-xs text-danger">
                          {errors.longitude}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4 dark:border-gray-700 dark:bg-[#222]">
                <p className="hidden text-xs text-gray-500 dark:text-gray-400 sm:block">
                  <span className="text-danger">*</span> Required fields
                </p>

                <div className="ml-auto flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      resetForm();
                    }}
                    className="btn btn-outline-danger flex items-center gap-2"
                  >
                    <XCircle size={17} />
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="btn btn-primary flex items-center gap-2 disabled:opacity-60"
                  >
                    <Save size={17} />
                    {saving
                      ? "Saving..."
                      : editingCamera
                      ? "Update Camera"
                      : "Save Camera"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default Cameras;
