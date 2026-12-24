import React, { useEffect, useState } from "react";
import { Location, Floor, Block, Branch } from "../types/types";
import { Edit, Plus, Save, Trash2, XCircle } from "lucide-react";
import Swal from "sweetalert2";
import { CommonHelper } from "../helper/helper";
import { CommonService } from "../service/commonservice.page";
import { ArrowRight } from "lucide-react";

const Locations = () => {
  const udata = CommonHelper.GetUserData();
  const user_id = udata?.id;

  const [showModal, setShowModal] = useState(false);
  const [locations, setLocations] = useState<Location[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    branch_id: "",
    floor_id: "",
    name: "",
    description: "",
    display_order: 0,
  });

  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  // Filter Floors Based on Selected Branch (through their parent Block)
  const filteredFloors = floors.filter((floor) => {
    const block = blocks.find((item) => item.id === floor.block_id);
    return block?.branch_id === formData.branch_id;
  });

  // Search
  const filterData = locations.filter((location) => {
    const text = searchText.toLowerCase();

    const floor = floors.find((item) => item.id === location.floor_id);
    const block = blocks.find((item) => item.id === floor?.block_id);

    const branchName =
      branches.find((branch) => branch.id === block?.branch_id)?.name || "";

    const blockName = block?.name || "";
    const floorName = floor?.name || "";

    return (
      location.name?.toLowerCase().includes(text) ||
      location.description?.toLowerCase().includes(text) ||
      floorName.toLowerCase().includes(text) ||
      blockName.toLowerCase().includes(text) ||
      branchName.toLowerCase().includes(text)
    );
  });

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

  const handleItemsPerPageChange = (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    setItemsPerPage(Number(e.target.value));
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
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

        for (
          let i = currentPage - 1;
          i <= currentPage + 1;
          i++
        ) {
          pages.push(i);
        }

        pages.push(-1);
        pages.push(totalPages);
      }
    }

    return pages;
  };

  // Reset Form
  const resetForm = () => {
    setFormData({
      branch_id: "",
      floor_id: "",
      name: "",
      description: "",
      display_order: 0,
    });

    setEditingLocation(null);
  };

  // Load Locations, Floors, Blocks and Branches
  const loadData = async () => {
    try {
      setLoading(true);

      const [
        locationData,
        floorData,
        blockData,
        branchData,
      ] = await Promise.all([
        CommonService.GetAll("/LocationList"),
        CommonService.GetAll("/FloorList"),
        CommonService.GetAll("/BlockList"),
        CommonService.GetAll("/BranchList"),
      ]);

      setLocations(Array.isArray(locationData) ? locationData : []);
      setFloors(Array.isArray(floorData) ? floorData : []);
      setBlocks(Array.isArray(blockData) ? blockData : []);
      setBranches(Array.isArray(branchData) ? branchData : []);
    } catch (error) {
      console.error("Error loading data:", error);
      CommonHelper.ErrorToaster("Unable to load data");
    } finally {
      setLoading(false);
    }
  };

  // Branch Change
  const handleBranchChange = (branchId: string) => {
    setFormData((prevData) => ({
      ...prevData,
      branch_id: branchId,
      floor_id: "",
    }));
  };

  // Edit Location
  const handleEdit = (location: Location) => {
    const selectedFloor = floors.find(
      (floor) => floor.id === location.floor_id
    );

    const selectedBlock = blocks.find(
      (block) => block.id === selectedFloor?.block_id
    );

    setEditingLocation(location);

    setFormData({
      branch_id: selectedBlock?.branch_id || "",
      floor_id: location.floor_id,
      name: location.name,
      description: location.description || "",
      display_order: location.display_order,
    });

    setShowModal(true);
  };

  // Delete Location
  const handleDelete = async (location: Location) => {
    Swal.fire({
      icon: "warning",
      title: "Are you sure?",
      text: "You want to Delete " + location.name + "!",
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "red",
      padding: "2em",
      customClass: { popup: "sweet-alerts" },
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const res: any = await CommonService.CommonDelete(
            `/LocationDelete/${location.id}`
          );

          if (res.Type === "S") {
            await loadData();
            CommonHelper.SuccessToaster(res.Message);
          } else {
            if (
              res?.Message?.includes(
                "Integrity constraint violation: 1451"
              )
            ) {
              CommonHelper.ErrorToaster(
                "Location cannot be deleted because it is referenced elsewhere"
              );
            } else {
              CommonHelper.ErrorToaster(
                res.Message || "Delete operation failed"
              );
            }
          }
        } catch (error) {
          console.error("Error deleting location:", error);
          CommonHelper.ErrorToaster("An error occurred");
        }
      }
    });
  };

  // Insert / Update Location
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.branch_id) {
      CommonHelper.ErrorToaster("Please select a branch");
      return;
    }

    if (!formData.floor_id) {
      CommonHelper.ErrorToaster("Please select a floor");
      return;
    }

    if (!formData.name.trim()) {
      CommonHelper.ErrorToaster("Please enter the location name");
      return;
    }

    if (formData.display_order <= 0) {
      CommonHelper.ErrorToaster("Please enter the display order");
      return;
    }

    try {
      let result: any;

      if (editingLocation) {
        const pay = {
          floor_id: formData.floor_id,
          name: formData.name,
          description: formData.description,
          display_order: formData.display_order,
          id: editingLocation.id,
        };

        result = await CommonService.CommonPut(
          pay,
          "/LocationUpdate"
        );
      } else {
        result = await CommonService.CommonPost(
          {
            floor_id: formData.floor_id,
            name: formData.name,
            description: formData.description,
            display_order: formData.display_order,
            created_by_id: user_id,
          },
          "/LocationInsert"
        );
      }

      if (result.Type === "S") {
        CommonHelper.SuccessToaster(result.Message);

        await loadData();

        setShowModal(false);
        resetForm();
      } else {
        CommonHelper.ErrorToaster(
          result.Message || "Operation failed"
        );
      }
    } catch (error) {
      console.error("Error saving location:", error);
      CommonHelper.ErrorToaster("An error occurred");
    }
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
            Location Details
          </h2>

          <p className="text-gray-600 dark:border-white-light">
            Manage Locations in the Organisation
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Plus size={20} />
            Add Location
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

      {/* Location Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Branch / Block / Floor / Location
                </th>

                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Description
                </th>

                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Display Order
                </th>

                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="bg-white divide-y divide-gray-200">
              {currentItems.length > 0 ? (
                currentItems.map((location) => {
                  const floor = floors.find(
                    (item) => item.id === location.floor_id
                  );

                  const block = blocks.find(
                    (item) => item.id === floor?.block_id
                  );

                  const branchName =
                    branches.find(
                      (branch) => branch.id === block?.branch_id
                    )?.name || "-";

                  return (
                    <tr
                      key={location.id}
                      className="hover:bg-gray-50 dark:text-white-light dark:bg-black dark:hover:bg-gray-800"
                    >
                    <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-400 dark:text-gray-300">
                        {branchName}
                        </span>

                        <ArrowRight size={12} className="text-gray-400 dark:text-gray-500" />

                        <span className="text-sm font-medium text-gray-400 dark:text-gray-300">
                        {block?.name || "-"}
                        </span>

                        <ArrowRight size={12} className="text-gray-400 dark:text-gray-500" />

                        <span className="text-sm font-medium text-gray-400 dark:text-gray-300">
                        {floor?.name || "-"}
                        </span>

                        <ArrowRight size={12} className="text-gray-400 dark:text-gray-500" />

                        <span className="rounded-full border border-blue-400 px-3 py-1 text-sm font-semibold text-blue-400">
                        {location.name}
                        </span>
                    </div>
                    </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500 dark:text-white-light">
                          {location.description}
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500 dark:text-white-light">
                          {location.display_order}
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleEdit(location)}
                            className="bg-blue-600 hover:bg-blue-700 flex items-center gap-1 rounded-full p-2"
                          >
                            <Edit size={20} className="!text-white" />
                          </button>

                          <button
                            onClick={() => handleDelete(location)}
                            className="bg-red-600 hover:bg-red-700 flex items-center gap-1 rounded-full p-2"
                          >
                            <Trash2 size={20} className="!text-white" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={4}
                    className="px-6 py-8 text-center text-gray-500 dark:text-white-light"
                  >
                    No locations found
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
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full border dark:border-white-light dark:bg-black dark:text-white-light">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white-light">
                {editingLocation ? "Edit Location" : "Add Location"}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Branch */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
                  Branch <span className="text-red-500">*</span>
                </label>

                <select
                  value={formData.branch_id}
                  onChange={(e) => handleBranchChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                  required
                >
                  <option value="">Select Branch</option>

                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Block / Floor */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
                  Block / Floor <span className="text-red-500">*</span>
                </label>

                <select
                  value={formData.floor_id}
                  onChange={(e) =>
                    setFormData((prevData) => ({
                      ...prevData,
                      floor_id: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black disabled:opacity-50"
                  required
                  disabled={!formData.branch_id}
                >
                  <option value="">
                    {formData.branch_id
                      ? "Select Block / Floor"
                      : "Select Branch First"}
                  </option>

                  {filteredFloors.map((floor) => {
                    const block = blocks.find(
                      (item) => item.id === floor.block_id
                    );

                    return (
                      <option key={floor.id} value={floor.id}>
                        {block?.name || "Unknown Block"} → {floor.name}
                      </option>
                    );
                  })}
                </select>

                {formData.branch_id && filteredFloors.length === 0 && (
                  <p className="text-xs text-red-500 mt-1">
                    No floors available for this branch.
                  </p>
                )}
              </div>

              {/* Location Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
                  Location Name <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prevData) => ({
                      ...prevData,
                      name: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
                  Description <span className="text-red-500">*</span>
                </label>

                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prevData) => ({
                      ...prevData,
                      description: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                  required
                />
              </div>

              {/* Display Order */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
                  Display Order <span className="text-red-500">*</span>
                </label>

                <input
                  type="number"
                  min={1}
                  value={formData.display_order}
                  onChange={(e) =>
                    setFormData((prevData) => ({
                      ...prevData,
                      display_order: e.target.value
                        ? parseInt(e.target.value)
                        : 0,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                  required
                />
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 text-gray-200 bg-black hover:bg-black rounded-lg transition-colors flex gap-2 items-center border dark:border-white-light"
                >
                  <XCircle />
                  Cancel
                </button>

                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors flex gap-2 items-center"
                >
                  <Save />
                  {editingLocation ? "Update" : "Create"} Location
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Locations;
