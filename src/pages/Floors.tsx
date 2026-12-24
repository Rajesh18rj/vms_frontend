import React, { useEffect, useState } from "react";
import { Floor, Block, Branch } from "../types/types";
import { Edit, Plus, Save, Trash2, XCircle } from "lucide-react";
import Swal from "sweetalert2";
import { CommonHelper } from "../helper/helper";
import { CommonService } from "../service/commonservice.page";
import { ArrowRight } from "lucide-react";


const Floors = () => {
  const udata = CommonHelper.GetUserData();
  const user_id = udata?.id;

  const [showModal, setShowModal] = useState(false);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [editingFloor, setEditingFloor] = useState<Floor | null>(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    branch_id: "",
    block_id: "",
    name: "",
    description: "",
    display_order: 0,
  });

  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  // Filter Blocks Based on Selected Branch
  const filteredBlocks = blocks.filter(
    (block) => block.branch_id === formData.branch_id
  );

  // Search
  const filterData = floors.filter((floor) => {
    const text = searchText.toLowerCase();

    const block = blocks.find((item) => item.id === floor.block_id);
    const blockName = block?.name || "";

    const branchName =
      branches.find((branch) => branch.id === block?.branch_id)?.name || "";

    return (
      floor.name?.toLowerCase().includes(text) ||
      floor.description?.toLowerCase().includes(text) ||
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
      block_id: "",
      name: "",
      description: "",
      display_order: 0,
    });

    setEditingFloor(null);
  };

  // Load Floors, Blocks and Branches
  const loadData = async () => {
    try {
      setLoading(true);

      const [floorData, blockData, branchData] = await Promise.all([
        CommonService.GetAll("/FloorList"),
        CommonService.GetAll("/BlockList"),
        CommonService.GetAll("/BranchList"),
      ]);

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
      block_id: "",
    }));
  };

  // Edit Floor
  const handleEdit = (floor: Floor) => {
    const selectedBlock = blocks.find(
      (block) => block.id === floor.block_id
    );

    setEditingFloor(floor);

    setFormData({
      branch_id: selectedBlock?.branch_id || "",
      block_id: floor.block_id,
      name: floor.name,
      description: floor.description || "",
      display_order: floor.display_order,
    });

    setShowModal(true);
  };

  // Delete Floor
  const handleDelete = async (floor: Floor) => {
    Swal.fire({
      icon: "warning",
      title: "Are you sure?",
      text: "You want to Delete " + floor.name + "!",
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "red",
      padding: "2em",
      customClass: { popup: "sweet-alerts" },
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const res: any = await CommonService.CommonDelete(
            `/FloorDelete/${floor.id}`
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
                "Floor cannot be deleted because it is referenced elsewhere"
              );
            } else {
              CommonHelper.ErrorToaster(
                res.Message || "Delete operation failed"
              );
            }
          }
        } catch (error) {
          console.error("Error deleting floor:", error);
          CommonHelper.ErrorToaster("An error occurred");
        }
      }
    });
  };

  // Insert / Update Floor
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.branch_id) {
      CommonHelper.ErrorToaster("Please select a branch");
      return;
    }

    if (!formData.block_id) {
      CommonHelper.ErrorToaster("Please select a block");
      return;
    }

    if (formData.display_order <= 0) {
      CommonHelper.ErrorToaster("Please enter the display order");
      return;
    }

    try {
      let result: any;

      if (editingFloor) {
        const pay = {
          block_id: formData.block_id,
          name: formData.name,
          description: formData.description,
          display_order: formData.display_order,
          id: editingFloor.id,
        };

        result = await CommonService.CommonPut(
          pay,
          "/FloorUpdate"
        );
      } else {
        result = await CommonService.CommonPost(
          {
            block_id: formData.block_id,
            name: formData.name,
            description: formData.description,
            display_order: formData.display_order,
            created_by_id: user_id,
          },
          "/FloorInsert"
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
      console.error("Error saving floor:", error);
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
            Floor Details
          </h2>

          <p className="text-gray-600 dark:border-white-light">
            Manage Floors in the Organisation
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
            Add Floor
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

      {/* Floor Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>

                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Branch / Block / Floor Name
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
                currentItems.map((floor) => {
                  const block = blocks.find(
                    (item) => item.id === floor.block_id
                  );

                  const branchName =
                    branches.find(
                      (branch) => branch.id === block?.branch_id
                    )?.name || "-";

                  return (
                    <tr
                      key={floor.id}
                      className="hover:bg-gray-50 dark:text-white-light dark:bg-black dark:hover:bg-gray-800"
                    >

        <td className="px-6 py-4">
            <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-400 dark:text-gray-300">
                    {branches.find(
                        (branch) =>
                            branch.id ===
                            blocks.find((block) => block.id === floor.block_id)?.branch_id
                    )?.name || ""}
                </span>

                <ArrowRight
                    size={12}
                    strokeWidth={1.5}
                    className="text-gray-400 dark:text-gray-500"
                />

                <span className="text-sm font-medium text-gray-400 dark:text-gray-300">
                    {blocks.find((block) => block.id === floor.block_id)?.name || ""}
                </span>

                <ArrowRight
                    size={12}
                    strokeWidth={1.5}
                    className="text-gray-400 dark:text-gray-500"
                />

                <span className="rounded-full border border-blue-400 px-3 py-1 text-sm font-semibold text-blue-400">
                    {floor.name}
                </span>
            </div>
        </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500 dark:text-white-light">
                          {floor.description}
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500 dark:text-white-light">
                          {floor.display_order}
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleEdit(floor)}
                            className="bg-blue-600 hover:bg-blue-700 flex items-center gap-1 rounded-full p-2"
                          >
                            <Edit size={20} className="!text-white" />
                          </button>

                          <button
                            onClick={() => handleDelete(floor)}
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
                    colSpan={6}
                    className="px-6 py-8 text-center text-gray-500 dark:text-white-light"
                  >
                    No floors found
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
                {editingFloor ? "Edit Floor" : "Add Floor"}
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

              {/* Block */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
                  Block <span className="text-red-500">*</span>
                </label>

                <select
                  value={formData.block_id}
                  onChange={(e) =>
                    setFormData((prevData) => ({
                      ...prevData,
                      block_id: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black disabled:opacity-50"
                  required
                  disabled={!formData.branch_id}
                >
                  <option value="">
                    {formData.branch_id
                      ? "Select Block"
                      : "Select Branch First"}
                  </option>

                  {filteredBlocks.map((block) => (
                    <option key={block.id} value={block.id}>
                      {block.name}
                    </option>
                  ))}
                </select>

                {formData.branch_id && filteredBlocks.length === 0 && (
                  <p className="text-xs text-red-500 mt-1">
                    No blocks available for this branch.
                  </p>
                )}
              </div>

              {/* Floor Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
                  Floor Name <span className="text-red-500">*</span>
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
                  {editingFloor ? "Update" : "Create"} Floor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Floors;
