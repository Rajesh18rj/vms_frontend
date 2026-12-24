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
  Edit,
  Plus,
  Save,
  Trash2,
  XCircle,
  Server,
  MapPin,
  Settings,
} from "lucide-react";
import Swal from "sweetalert2";
import { CommonHelper } from "../helper/helper";
import { CommonService } from "../service/commonservice.page";

const NVRs = () => {
  const udata = CommonHelper.GetUserData();
  const user_id = udata?.id;

  const [nvrs, setNVRs] = useState<NVR[]>([]);
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);

  const [showModal, setShowModal] = useState(false);
  const [editingNVR, setEditingNVR] = useState<NVR | null>(null);
  const [loading, setLoading] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    asset_number: "",
    serial_number: "",
    model_name: "",
    manufacturer_id: "",
    ip_address: "",
    username: "",
    password: "",
    branch_id: "",
    location_id: "",
    installed_date: "",
    display_order: 0,
    status: true,
  });

  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  // Filter locations based on selected branch.
  const filteredLocations = locations.filter((location) => {
    const floor = floors.find((item) => item.id === location.floor_id);
    const block = blocks.find((item) => item.id === floor?.block_id);
    return block?.branch_id === formData.branch_id;
  });

  // Search and filter.
  const filterData = nvrs.filter((nvr) => {
    const search = searchText.toLowerCase();

    const manufacturer = manufacturers.find(
      (m) => m.id === nvr.manufacturer_id
    );

    const location = locations.find((l) => l.id === nvr.location_id);
    const floor = floors.find((f) => f.id === location?.floor_id);
    const block = blocks.find((b) => b.id === floor?.block_id);
    const branch = branches.find((b) => b.id === block?.branch_id);

    return (
      nvr.asset_number?.toLowerCase().includes(search) ||
      nvr.serial_number?.toLowerCase().includes(search) ||
      nvr.model_name?.toLowerCase().includes(search) ||
      nvr.ip_address?.toLowerCase().includes(search) ||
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

  const currentItems = filterData.slice(
    indexOfFirstItem,
    indexOfLastItem
  );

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
        nvrData,
        manufacturerData,
        locationData,
        branchData,
        blockData,
        floorData,
      ] = await Promise.all([
        CommonService.GetAll("/NVRList"),
        CommonService.GetAll("/ManufacturerList"),
        CommonService.GetAll("/LocationList"),
        CommonService.GetAll("/BranchList"),
        CommonService.GetAll("/BlockList"),
        CommonService.GetAll("/FloorList"),
      ]);

      setNVRs(Array.isArray(nvrData) ? nvrData : []);
      setManufacturers(
        Array.isArray(manufacturerData) ? manufacturerData : []
      );
      setLocations(Array.isArray(locationData) ? locationData : []);
      setBranches(Array.isArray(branchData) ? branchData : []);
      setBlocks(Array.isArray(blockData) ? blockData : []);
      setFloors(Array.isArray(floorData) ? floorData : []);
    } catch (error) {
      console.error("Error loading NVR data:", error);
      CommonHelper.ErrorToaster("Unable to load data");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      asset_number: "",
      serial_number: "",
      model_name: "",
      manufacturer_id: "",
      ip_address: "",
      username: "",
      password: "",
      branch_id: "",
      location_id: "",
      installed_date: "",
      display_order: 0,
      status: true,
    });

    setEditingNVR(null);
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

    if (!formData.branch_id) {
      newErrors.branch_id = "Please select a branch";
    }

    if (!formData.location_id) {
      newErrors.location_id = "Please select an installation location";
    }

    if (formData.ip_address.trim()) {
      const ipRegex =
        /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;

      if (!ipRegex.test(formData.ip_address.trim())) {
        newErrors.ip_address = "Enter a valid IPv4 address";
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

  const handleEdit = (nvr: NVR) => {
    const selectedLocation = locations.find(
      (location) => location.id === nvr.location_id
    );

    const selectedFloor = floors.find(
      (floor) => floor.id === selectedLocation?.floor_id
    );

    const selectedBlock = blocks.find(
      (block) => block.id === selectedFloor?.block_id
    );

    setEditingNVR(nvr);

    setFormData({
      asset_number: nvr.asset_number || "",
      serial_number: nvr.serial_number || "",
      model_name: nvr.model_name || "",
      manufacturer_id: nvr.manufacturer_id || "",
      ip_address: nvr.ip_address || "",
      username: nvr.username || "",
      password: nvr.password || "",
      branch_id: selectedBlock?.branch_id || "",
      location_id: nvr.location_id || "",
      installed_date: nvr.installed_date
        ? nvr.installed_date.substring(0, 10)
        : "",
      display_order: nvr.display_order || 0,
      status: Boolean(nvr.status),
    });

    setErrors({});
    setShowModal(true);
  };

  const handleDelete = async (nvr: NVR) => {
    Swal.fire({
      icon: "warning",
      title: "Are you sure?",
      text: `You want to delete ${nvr.asset_number || "this NVR"}?`,
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#e7515a",
      padding: "2em",
      customClass: { popup: "sweet-alerts" },
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const res: any = await CommonService.CommonDelete(
            `/NVRDelete/${nvr.id}`
          );

          if (res.Type === "S") {
            CommonHelper.SuccessToaster(res.Message);
            loadData();
          } else {
            if (
              res?.Message?.includes(
                "Integrity constraint violation: 1451"
              )
            ) {
              CommonHelper.ErrorToaster(
                "NVR cannot be deleted because it is referenced elsewhere"
              );
            } else {
              CommonHelper.ErrorToaster(
                res.Message || "Delete operation failed"
              );
            }
          }
        } catch (error) {
          console.error("Error deleting NVR:", error);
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
      const payload = {
        asset_number: formData.asset_number.trim() || null,
        serial_number: formData.serial_number.trim() || null,
        model_name: formData.model_name.trim() || null,
        manufacturer_id: formData.manufacturer_id || null,
        ip_address: formData.ip_address.trim() || null,
        username: formData.username.trim() || null,
        password: formData.password.trim() || null,
        location_id: formData.location_id || null,
        installed_date: formData.installed_date || null,
        display_order: formData.display_order || null,
        status: formData.status,
      };

      let result: any;

      if (editingNVR) {
        result = await CommonService.CommonPut(
          {
            id: editingNVR.id,
            ...payload,
            updated_by_id: user_id,
          },
          "/NVRUpdate"
        );
      } else {
        result = await CommonService.CommonPost(
          {
            ...payload,
            created_by_id: user_id,
          },
          "/NVRInsert"
        );
      }

      if (result.Type === "S") {
        CommonHelper.SuccessToaster(result.Message);
        setShowModal(false);
        resetForm();
        loadData();
      } else {
        CommonHelper.ErrorToaster(result.Message);
      }
    } catch (error) {
      console.error("Error saving NVR:", error);
      CommonHelper.ErrorToaster("An error occurred");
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
      for (
        let i = currentPage - 1;
        i <= currentPage + 1;
        i++
      ) {
        pages.push(i);
      }
      pages.push(-1, totalPages);
    }

    return pages;
  };

  // Input styling.
  const inputClass =
    "form-input w-full rounded-lg border-gray-300 bg-white py-2.5 text-sm shadow-sm transition focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-gray-700 dark:bg-[#121212] dark:text-white";

  // Improved dropdown styling.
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
            NVR Management
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage your NVR devices.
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
          Add NVR
        </button>
      </div>

      {/* Table */}
      <div className="panel">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h5 className="text-lg font-semibold dark:text-white">
            NVR List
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
                <th>Serial Number</th>
                <th>Model</th>
                <th>Manufacturer</th>
                <th>IP Address</th>
                <th>Location</th>
                <th>Installed Date</th>
                <th>Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>

            <tbody>
              {currentItems.length > 0 ? (
                currentItems.map((nvr) => {
                  const manufacturer = manufacturers.find(
                    (m) => m.id === nvr.manufacturer_id
                  );

                  const location = locations.find(
                    (l) => l.id === nvr.location_id
                  );

                  const floor = floors.find(
                    (f) => f.id === location?.floor_id
                  );

                  const block = blocks.find(
                    (b) => b.id === floor?.block_id
                  );

                  const branch = branches.find(
                    (b) => b.id === block?.branch_id
                  );

                  return (
                    <tr key={nvr.id}>
                      <td>
                        <span className="font-semibold text-gray-800 dark:text-white">
                          {nvr.asset_number || "-"}
                        </span>
                      </td>

                      <td>{nvr.serial_number || "-"}</td>
                      <td>{nvr.model_name || "-"}</td>
                      <td>{manufacturer?.name || "-"}</td>
                      <td>{nvr.ip_address || "-"}</td>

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
                        {nvr.installed_date
                          ? nvr.installed_date.substring(0, 10)
                          : "-"}
                      </td>

                      <td>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            nvr.status
                              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                              : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                          }`}
                        >
                          {nvr.status ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td>
                        <div className="flex items-center justify-center gap-4">
                          <button
                            type="button"
                            onClick={() => handleEdit(nvr)}
                            title="Edit"
                            className="text-primary hover:text-primary/80"
                          >
                            <Edit size={18} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(nvr)}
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
                  <td colSpan={9} className="py-6 text-center text-gray-500">
                    No NVR records found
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
        <div className="fixed z-50 inset-0 flex items-center justify-center overflow-y-auto bg-gray-500/60">
<div className="flex max-h-[98vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-[#1b1b1b]">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-5 dark:border-gray-700 dark:bg-[#222]">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Server size={21} />
                </div>

                <div>
                  <h5 className="text-lg font-bold text-gray-800 dark:text-white">
                    {editingNVR ? "Edit NVR" : "Add New NVR"}
                  </h5>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {editingNVR
                      ? "Update the device information below."
                      : "Enter the device information to register a new NVR."}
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

                {/* Device Details */}
                <div className="mb-5 rounded-xl border border-gray-200 p-5 dark:border-gray-700">
                  <div className="mb-5 flex items-center gap-3 border-b border-gray-100 pb-3 dark:border-gray-700">
                    <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                      <Server size={18} />
                    </div>

                    <div>
                      <h6 className="text-sm font-semibold text-gray-800 dark:text-white">
                        Device Details
                      </h6>
                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        Basic NVR device information
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Asset Number
                      </label>
                      <input
                        type="text"
                        value={formData.asset_number}
                        onChange={(e) =>
                          handleFieldChange("asset_number", e.target.value)
                        }
                        placeholder="Enter asset number"
                        className={inputClass}
                      />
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
                        Model Name
                      </label>
                      <input
                        type="text"
                        value={formData.model_name}
                        onChange={(e) =>
                          handleFieldChange("model_name", e.target.value)
                        }
                        placeholder="Enter model name"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Manufacturer
                      </label>
                      <select
                        value={formData.manufacturer_id}
                        onChange={(e) =>
                          handleFieldChange("manufacturer_id", e.target.value)
                        }
                        className={selectClass}
                      >
                        <option value="">Select Manufacturer</option>
                        {manufacturers.map((manufacturer) => (
                          <option key={manufacturer.id} value={manufacturer.id}>
                            {manufacturer.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        IP Address
                      </label>
                      <input
                        type="text"
                        value={formData.ip_address}
                        onChange={(e) =>
                          handleFieldChange("ip_address", e.target.value)
                        }
                        placeholder="e.g. 192.168.1.100"
                        className={getInputClass("ip_address")}
                      />
                      {errors.ip_address && (
                        <p className="mt-1.5 text-xs text-danger">
                          {errors.ip_address}
                        </p>
                      )}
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


            {/* NVR Login Credentials */}
            <div className="mb-5 rounded-xl border border-gray-200 p-5 dark:border-gray-700">
            <div className="mb-5 flex items-center gap-3 border-b border-gray-100 pb-3 dark:border-gray-700">
                <div className="rounded-lg bg-green-50 p-2 text-green-600 dark:bg-green-900/20 dark:text-green-400">
                <Settings size={18} />
                </div>

                <div>
                <h6 className="text-sm font-semibold text-gray-800 dark:text-white">
                    NVR Login Credentials
                </h6>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                    Credentials used to access the NVR device
                </p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Username
                </label>
                <input
                    type="text"
                    autoComplete="off"
                    value={formData.username}
                    onChange={(e) =>
                    handleFieldChange("username", e.target.value)
                    }
                    placeholder="Enter NVR username"
                    className={inputClass}
                />
                </div>

                <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Password
                </label>
                <input
                    type="password"
                    autoComplete="new-password"
                    value={formData.password}
                    onChange={(e) =>
                    handleFieldChange("password", e.target.value)
                    }
                    placeholder="Enter NVR password"
                    className={inputClass}
                />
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
                        Select where this NVR device is installed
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
                            location_id: "",
                          });

                          setErrors((prev) => ({
                            ...prev,
                            branch_id: "",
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
                        Block / Floor / Location{" "}
                        <span className="text-danger">*</span>
                      </label>

                      <select
                        value={formData.location_id}
                        onChange={(e) =>
                          handleFieldChange("location_id", e.target.value)
                        }
                        disabled={!formData.branch_id}
                        className={`${getSelectClass("location_id")} disabled:cursor-not-allowed disabled:opacity-50`}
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

                      {errors.location_id && (
                        <p className="mt-1.5 text-xs text-danger">
                          {errors.location_id}
                        </p>
                      )}

                      {formData.branch_id &&
                        filteredLocations.length === 0 && (
                          <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                            No locations available for this branch.
                          </p>
                        )}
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
                        Installation date and display sequence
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
                    className="btn btn-primary flex items-center gap-2"
                  >
                    <Save size={17} />
                    {editingNVR ? "Update NVR" : "Save NVR"}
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

export default NVRs;
