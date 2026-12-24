
import React, { useEffect, useState } from "react";
import { Edit, Plus, Save, Trash2, XCircle, Camera } from "lucide-react";
import Swal from "sweetalert2";
import { CommonHelper } from "../helper/helper";
import { CommonService } from "../service/commonservice.page";

interface CameraOption {
  id: string;
  name: string;
  asset_no?: string;
  model_name?: string;
  type?: string;
  ip_address?: string;
}

interface FavouriteDetail {
  id?: string;
  favourite_camera_id?: string;
  camera_id: string;
  created_by_id?: string;
}

interface FavouriteCamera {
  id: string;
  name: string;
  created_on?: string;
  details?: FavouriteDetail[];
}

const FavouriteCameras = () => {
  const udata = CommonHelper.GetUserData();
  const user_id = udata?.id;

  const [showModal, setShowModal] = useState(false);
  const [favourites, setFavourites] = useState<FavouriteCamera[]>([]);
  const [availableCameras, setAvailableCameras] = useState<CameraOption[]>([]);
  const [editingFavourite, setEditingFavourite] =
    useState<FavouriteCamera | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
  });

  const [selectedCameraIds, setSelectedCameraIds] = useState<string[]>([]);
  const [existingDetails, setExistingDetails] = useState<FavouriteDetail[]>([]);
  const [cameraSearch, setCameraSearch] = useState("");

  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  // Extract data from API response
  const getResponseData = (response: any) => {
    return response?.Data ?? response?.data ?? response;
  };

  // Search favourite groups
  const filterData = favourites.filter((item) =>
    item.name?.toLowerCase().includes(searchText.toLowerCase())
  );

  // Pagination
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

  // Load favourite groups and available cameras
  const loadData = async () => {
    try {
      setLoading(true);

      const [favouriteData, cameraData] = await Promise.all([
        CommonService.GetAll("/FavouriteCameraList"),
        CommonService.GetAll("/FavouriteCameraDetailList"),
      ]);

      const groups = getResponseData(favouriteData);
      const cameras = getResponseData(cameraData);

      setFavourites(Array.isArray(groups) ? groups : []);
      setAvailableCameras(Array.isArray(cameras) ? cameras : []);
    } catch (error) {
      console.error("Error loading favourite cameras:", error);
      CommonHelper.ErrorToaster("Unable to load favourite cameras");
    } finally {
      setLoading(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: "",
    });

    setSelectedCameraIds([]);
    setExistingDetails([]);
    setEditingFavourite(null);
    setCameraSearch("");
  };

  // Open add modal
  const handleAdd = () => {
    resetForm();
    setShowModal(true);
  };

  // Edit favourite group
  const handleEdit = async (item: FavouriteCamera) => {
    try {
      const response: any = await CommonService.GetAll(
        `/FavouriteCameraById/${item.id}`
      );

      const favourite = getResponseData(response) as FavouriteCamera;

      if (!favourite?.id) {
        CommonHelper.ErrorToaster("Unable to load favourite camera details");
        return;
      }

      const details = Array.isArray(favourite.details)
        ? favourite.details
        : [];

      setEditingFavourite(favourite);

      setFormData({
        name: favourite.name || "",
      });

      setExistingDetails(details);

      setSelectedCameraIds(
        details.map((detail) => String(detail.camera_id))
      );

      setCameraSearch("");
      setShowModal(true);
    } catch (error) {
      console.error("Error loading favourite camera:", error);
      CommonHelper.ErrorToaster("Unable to load favourite camera details");
    }
  };

  // Select / unselect camera
  const handleCameraSelection = (cameraId: string) => {
    setSelectedCameraIds((previous) => {
      if (previous.includes(cameraId)) {
        return previous.filter((id) => id !== cameraId);
      }

      return [...previous, cameraId];
    });
  };

  // Delete favourite group
  const handleDelete = async (item: FavouriteCamera) => {
    Swal.fire({
      icon: "warning",
      title: "Are you sure?",
      text: `You want to delete ${item.name}?`,
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "red",
      padding: "2em",
      customClass: { popup: "sweet-alerts" },
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const response: any = await CommonService.CommonDelete(
            `/FavouriteCameraDelete/${item.id}`
          );

          if (response.Type === "S") {
            await loadData();
            CommonHelper.SuccessToaster(response.Message);
          } else {
            CommonHelper.ErrorToaster(
              response.Message || "Delete operation failed"
            );
          }
        } catch (error) {
          console.error("Error deleting favourite camera:", error);
          CommonHelper.ErrorToaster("An error occurred");
        }
      }
    });
  };

  // Insert / Update favourite group
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      CommonHelper.ErrorToaster("Please enter the favourite group name");
      return;
    }

    if (selectedCameraIds.length === 0) {
      CommonHelper.ErrorToaster("Please select at least one camera");
      return;
    }

    try {
      setSaving(true);

      let result: any;

      if (editingFavourite) {
        // Preserve existing detail IDs when updating.
        const details = selectedCameraIds.map((cameraId) => {
          const existingDetail = existingDetails.find(
            (detail) => String(detail.camera_id) === cameraId
          );

          if (existingDetail?.id) {
            return {
              id: existingDetail.id,
              camera_id: cameraId,
            };
          }

          return {
            camera_id: cameraId,
            created_by_id: user_id,
          };
        });

        const payload = {
          id: editingFavourite.id,
          name: formData.name.trim(),
          details,
        };

        result = await CommonService.CommonPut(
          payload,
          "/FavouriteCameraUpdate"
        );
      } else {
        const details = selectedCameraIds.map((cameraId) => ({
          camera_id: cameraId,
          created_by_id: user_id,
        }));

        const payload = {
          name: formData.name.trim(),
          created_by_id: user_id,
          details,
        };

        result = await CommonService.CommonPost(
          payload,
          "/FavouriteCameraInsert"
        );
      }

      if (result.Type === "S") {
        CommonHelper.SuccessToaster(result.Message);

        setShowModal(false);
        resetForm();

        await loadData();
      } else {
        CommonHelper.ErrorToaster(
          result.Message || "Operation failed"
        );
      }
    } catch (error) {
      console.error("Error saving favourite cameras:", error);
      CommonHelper.ErrorToaster("An error occurred");
    } finally {
      setSaving(false);
    }
  };

  // Camera search
  const filteredCameras = availableCameras.filter((camera) => {
    const text = cameraSearch.toLowerCase();

    return (
      camera.name?.toLowerCase().includes(text) ||
      camera.asset_no?.toLowerCase().includes(text) ||
      camera.ip_address?.toLowerCase().includes(text)
    );
  });

  const handlePageChange = (pageNumber: number) => {
    setCurrentPage(pageNumber);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleFirstPage = () => {
    setCurrentPage(1);
  };

  const handleLastPage = () => {
    if (totalPages > 0) {
      setCurrentPage(totalPages);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handleItemsPerPageChange = (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    setItemsPerPage(Number(e.target.value));
  };

  const getPageNumbers = () => {
    const pages: number[] = [];
    const maxPagesToShow = 5;

    if (totalPages <= maxPagesToShow) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) {
          pages.push(i);
        }

        pages.push(-1);
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push(-1);

        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push(-1);

        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }

        pages.push(-1);
        pages.push(totalPages);
      }
    }

    return pages;
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Page Header */}
      <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white-light">
            Favourite Cameras
          </h2>

          <p className="text-gray-600 dark:text-white-light">
            Manage your favourite camera groups
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            onClick={handleAdd}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Plus size={20} />
            Add Favourite
          </button>

          <input
            type="text"
            placeholder="Search..."
            className="px-3 py-2 border rounded-lg focus:ring focus:ring-purple-300 text-black dark:border-white-light dark:bg-black"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
      </div>

      {/* Favourite Camera Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Favourite Group Name
                </th>

                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created On
                </th>

                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="bg-white divide-y divide-gray-200">
              {currentItems.length > 0 ? (
                currentItems.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-gray-50 dark:text-white-light dark:bg-black dark:hover:bg-gray-800"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white-light">
                        {item.name}
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500 dark:text-white-light">
                        {item.created_on
                          ? new Date(item.created_on).toLocaleDateString()
                          : "-"}
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleEdit(item)}
                          className="bg-blue-600 hover:bg-blue-700 flex items-center gap-1 rounded-full p-2"
                          title="Edit"
                        >
                          <Edit size={20} className="!text-white" />
                        </button>

                        <button
                          onClick={() => handleDelete(item)}
                          className="bg-red-600 hover:bg-red-700 flex items-center gap-1 rounded-full p-2"
                          title="Delete"
                        >
                          <Trash2 size={20} className="!text-white" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={3}
                    className="px-6 py-8 text-center text-gray-500 dark:text-white-light"
                  >
                    No favourite cameras found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filterData.length > 0 && (
          <div className="flex items-center justify-between m-3 px-4 dark:text-white-light dark:bg-black flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-700 dark:text-white-light whitespace-nowrap">
                  Show
                </label>

                <select
                  value={itemsPerPage}
                  onChange={handleItemsPerPageChange}
                  className="px-2 py-1 border rounded-lg text-sm text-gray-600 dark:text-white-light dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={5}>5</option>
                  <option value={15}>15</option>
                  <option value={25}>25</option>
                </select>

                <span className="text-sm text-gray-700 dark:text-white-light whitespace-nowrap">
                  entries
                </span>
              </div>

              <div className="text-sm text-gray-700 dark:text-white-light">
                Showing {indexOfFirstItem + 1} to{" "}
                {Math.min(indexOfLastItem, filterData.length)} of{" "}
                {filterData.length} entries
              </div>
            </div>

            <ul className="inline-flex items-center gap-1">
              <li>
                <button
                  type="button"
                  onClick={handleFirstPage}
                  disabled={currentPage === 1}
                  className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${
                    currentPage === 1
                      ? "text-gray-400 border-gray-200 cursor-not-allowed"
                      : "text-dark hover:text-primary border-white-light dark:border-[#191e3a] hover:border-primary dark:hover:border-primary dark:text-white-light"
                  }`}
                >
                  {"<<"}
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={handlePrevPage}
                  disabled={currentPage === 1}
                  className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${
                    currentPage === 1
                      ? "text-gray-400 border-gray-200 cursor-not-allowed"
                      : "text-dark hover:text-primary border-white-light dark:border-[#191e3a] hover:border-primary dark:hover:border-primary dark:text-white-light"
                  }`}
                >
                  {"<"}
                </button>
              </li>

              {getPageNumbers().map((pageNum, index) => (
                <li key={index}>
                  {pageNum === -1 ? (
                    <span className="flex justify-center px-3.5 py-2">
                      ...
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handlePageChange(pageNum)}
                      className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${
                        currentPage === pageNum
                          ? "text-primary border-primary dark:border-primary dark:text-white-light"
                          : "text-dark hover:text-primary border-white-light dark:border-[#191e3a] hover:border-primary dark:hover:border-primary dark:text-white-light"
                      }`}
                    >
                      {pageNum}
                    </button>
                  )}
                </li>
              ))}

              <li>
                <button
                  type="button"
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages || totalPages === 0}
                  className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${
                    currentPage === totalPages || totalPages === 0
                      ? "text-gray-400 border-gray-200 cursor-not-allowed"
                      : "text-dark hover:text-primary border-white-light dark:border-[#191e3a] hover:border-primary dark:hover:border-primary dark:text-white-light"
                  }`}
                >
                  {">"}
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={handleLastPage}
                  disabled={currentPage === totalPages || totalPages === 0}
                  className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${
                    currentPage === totalPages || totalPages === 0
                      ? "text-gray-400 border-gray-200 cursor-not-allowed"
                      : "text-dark hover:text-primary border-white-light dark:border-[#191e3a] hover:border-primary dark:hover:border-primary dark:text-white-light"
                  }`}
                >
                  {">>"}
                </button>
              </li>
            </ul>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-500/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl border dark:border-white-light dark:bg-black dark:text-white-light max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white-light">
                {editingFavourite
                  ? "Edit Favourite Cameras"
                  : "Add Favourite Cameras"}
              </h3>

              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="text-gray-500 hover:text-red-500"
              >
                <XCircle size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Group Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
                  Favourite Group Name{" "}
                  <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  placeholder="Enter favourite group name"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                  required
                />
              </div>

              {/* Selected Cameras */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-white-light">
                    Selected Cameras
                  </label>

                  <span className="text-sm text-blue-600 font-medium">
                    {selectedCameraIds.length} selected
                  </span>
                </div>

                {selectedCameraIds.length > 0 ? (
                  <div className="flex flex-wrap gap-2 p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
                    {selectedCameraIds.map((cameraId) => {
                      const camera = availableCameras.find(
                        (item) => String(item.id) === cameraId
                      );

                      return (
                        <div
                          key={cameraId}
                          className="flex items-center gap-2 bg-blue-50 text-blue-700 dark:bg-gray-800 dark:text-white-light px-3 py-2 rounded-lg text-sm"
                        >
                          <Camera size={15} />

                          <span>
                            {camera?.name || `Camera ID: ${cameraId}`}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              handleCameraSelection(cameraId)
                            }
                            className="text-red-500 hover:text-red-700"
                            title="Remove camera"
                          >
                            <XCircle size={16} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 border border-dashed border-gray-300 dark:border-gray-700 rounded-lg text-center text-sm text-gray-500">
                    No cameras selected
                  </div>
                )}
              </div>

              {/* Available Cameras */}
              <div>
                <div className="flex justify-between items-center gap-3 flex-wrap mb-3">
                  <label className="text-sm font-medium text-gray-700 dark:text-white-light">
                    Available Cameras
                  </label>

                  <input
                    type="text"
                    placeholder="Search cameras..."
                    value={cameraSearch}
                    onChange={(e) => setCameraSearch(e.target.value)}
                    className="px-3 py-2 border rounded-lg text-sm text-black dark:border-white-light dark:bg-black dark:text-white-light"
                  />
                </div>

                <div className="border border-gray-200 dark:border-gray-700 rounded-lg max-h-64 overflow-y-auto">
                  {filteredCameras.length > 0 ? (
                    filteredCameras.map((camera) => {
                      const cameraId = String(camera.id);
                      const checked = selectedCameraIds.includes(cameraId);

                      return (
                        <label
                          key={camera.id}
                          className="flex items-center gap-3 px-4 py-3 border-b last:border-b-0 border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              handleCameraSelection(cameraId)
                            }
                            className="w-4 h-4 text-blue-600 rounded"
                          />

                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-gray-800 dark:text-white-light">
                              {camera.name}
                            </div>

                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              {camera.asset_no && (
                                <span>Asset: {camera.asset_no} </span>
                              )}

                              {camera.ip_address && (
                                <span> | IP: {camera.ip_address}</span>
                              )}
                            </div>
                          </div>
                        </label>
                      );
                    })
                  ) : (
                    <div className="px-4 py-8 text-center text-sm text-gray-500 dark:text-white-light">
                      No available cameras found
                    </div>
                  )}
                </div>
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  disabled={saving}
                  className="px-4 py-2 text-gray-200 bg-black hover:bg-black rounded-lg transition-colors flex gap-2 items-center border dark:border-white-light disabled:opacity-50"
                >
                  <XCircle />
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors flex gap-2 items-center disabled:opacity-50"
                >
                  <Save />
                  {saving
                    ? "Saving..."
                    : editingFavourite
                      ? "Update Favourite"
                      : "Create Favourite"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FavouriteCameras;
