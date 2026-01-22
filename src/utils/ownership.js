const { roleHierarchy } = require("../middleware/rbac");

const checkOwnership = (user, resource, resourceType) => {
  const userRole = user.role.name;
  const userId = user._id.toString();

  // Super admin and admin have access to everything
  if (userRole === "superadmin" || userRole === "admin") {
    return true;
  }

  switch (resourceType) {
    case "user":
      // Users can access their own profile
      // Managers and above can access user profiles
      return (
        userId === resource._id.toString() ||
        roleHierarchy[userRole] >= roleHierarchy["manager"]
      );

    // case 'application':
    //   // Students can access their own applications
    //   // Agents can access applications they created or for students they registered
    //   // Operations and above can access all applications
    //   if (roleHierarchy[userRole] >= roleHierarchy['operations']) {
    //     return true;
    //   }
    //   if (userRole === 'student') {
    //     return userId === resource.student.toString();
    //   }
    //   if (userRole === 'agent') {
    //     return userId === resource.agent?.toString();
    //   }
    //   return false;
    case "application":
      if (roleHierarchy[userRole] >= roleHierarchy["operations"]) {
        return true;
      }

      if (userRole === "student") {
        const studentId = resource.student?._id
          ? resource.student._id.toString()
          : resource.student?.toString();
        return userId === studentId;
      }

      if (userRole === "agent") {
        const agentId = resource.agent?._id
          ? resource.agent._id.toString()
          : resource.agent?.toString();
        return userId === agentId;
      }

      return false;

    case "document":
      // Users can access their own documents
      // Operations and above can access all documents
      return (
        userId === resource.user.toString() ||
        roleHierarchy[userRole] >= roleHierarchy["operations"]
      );

    case "commission":
      // Agents can access their own commissions
      // Managers and above can access all commissions
      return (
        (userRole === "agent" && userId === resource.agent.toString()) ||
        roleHierarchy[userRole] >= roleHierarchy["manager"]
      );

    case "task":
      // Users can access tasks assigned to them
      // Operations and above can access all tasks
      return (
        userId === resource.assignedTo?.toString() ||
        roleHierarchy[userRole] >= roleHierarchy["operations"]
      );

    default:
      return false;
  }
};

const canModify = (user, resource, resourceType) => {
  const userRole = user.role.name;
  const userId = user._id.toString();

  // Super admin and admin can modify everything
  if (userRole === "superadmin" || userRole === "admin") {
    return true;
  }

  switch (resourceType) {
    case "user":
      // Users can modify their own profile
      // Admins can modify any user
      return (
        userId === resource._id.toString() ||
        roleHierarchy[userRole] >= roleHierarchy["admin"]
      );

    case "application":
      // Operations and managers can modify application status
      // Agents can modify applications they created (limited fields)
      if (roleHierarchy[userRole] >= roleHierarchy["operations"]) {
        return true;
      }
      if (userRole === "agent") {
        return userId === resource.agent?.toString();
      }
      return false;

    case "document":
      // Users can modify their own documents
      // Operations and above can modify all documents
      return (
        userId === resource.user.toString() ||
        roleHierarchy[userRole] >= roleHierarchy["operations"]
      );

    case "commission":
      // Only admins can modify commissions
      return roleHierarchy[userRole] >= roleHierarchy["admin"];

    case "task":
      // Operations can modify tasks
      // Users can modify status of tasks assigned to them
      if (roleHierarchy[userRole] >= roleHierarchy["operations"]) {
        return true;
      }
      return userId === resource.assignedTo?.toString();

    default:
      return false;
  }
};

const canDelete = (user, resource, resourceType) => {
  const userRole = user.role.name;
  const userId = user._id.toString();

  // Super admin and admin can delete everything
  if (userRole === "superadmin" || userRole === "admin") {
    return true;
  }

  switch (resourceType) {
    case "user":
      // Only admins can delete users
      return roleHierarchy[userRole] >= roleHierarchy["admin"];

    case "application":
      // Only operations and above can delete applications
      return roleHierarchy[userRole] >= roleHierarchy["operations"];

    case "document":
      // Users can delete their own documents
      // Operations and above can delete all documents
      return (
        userId === resource.user.toString() ||
        roleHierarchy[userRole] >= roleHierarchy["operations"]
      );

    case "commission":
      // Only admins can delete commissions
      return roleHierarchy[userRole] >= roleHierarchy["admin"];

    case "task":
      // Only operations and above can delete tasks
      return roleHierarchy[userRole] >= roleHierarchy["operations"];

    default:
      return false;
  }
};

const filterByOwnership = (user, resources, resourceType) => {
  return resources.filter((resource) =>
    checkOwnership(user, resource, resourceType)
  );
};

module.exports = {
  checkOwnership,
  canModify,
  canDelete,
  filterByOwnership,
};
