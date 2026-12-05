/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number[]}
 */
var twoSum = function(nums, target) {
    let seen = {};
    for (let i=0; i<nums.length; i++) {
        comp = target - nums[i];
        if (comp in seen) {
          return [seen[comp], i];
        } 
        seen[nums[i]] = i;
    }
};

console.log(twoSum([2,7, 5,8], 9));